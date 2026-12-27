import { IDB_NAME, IDB_STORE, LEGACY_STORAGE_KEY } from '../constants.js';

let dbPromise = null;

function openDb() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB không khả dụng'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error || new Error('Không mở được IndexedDB'));
      };
    });
  }
  return dbPromise;
}

export async function loadPersistedState() {
  try {
    const db = await openDb();
    const idbData = await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get('root');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (idbData) return idbData;
  } catch {}

  try {
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      // Migrate legacy localStorage data into IndexedDB
      savePersistedState(parsed).catch(() => {});
      return parsed;
    }
  } catch {}

  return null;
}

export async function savePersistedState(state) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(state, 'root');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Lỗi lưu trữ IndexedDB'));
    });
    // Also persist lightweight config metadata in localStorage as backup
    try {
      localStorage.setItem(
        LEGACY_STORAGE_KEY + '_meta',
        JSON.stringify({
          appConfig: state.appConfig,
          folders: state.folders,
          updatedAt: Date.now(),
        })
      );
    } catch {}
    return { ok: true };
  } catch (err) {
    // Fallback to localStorage if IndexedDB is blocked (e.g. strict private mode)
    try {
      localStorage.setItem(
        LEGACY_STORAGE_KEY,
        JSON.stringify({
          appConfig: state.appConfig,
          folders: state.folders,
          savedSignatures: (state.savedSignatures || []).slice(0, 8),
          documents: (state.documents || []).slice(0, 10),
        })
      );
      return { ok: true, fallback: true };
    } catch (e2) {
      return { ok: false, error: err?.message || e2?.message || 'Bộ nhớ trình duyệt đã đầy' };
    }
  }
}
