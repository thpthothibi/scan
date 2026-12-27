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
  let idbData=null,legacyData=null;
  try {
    const db=await openDb();
    idbData=await new Promise((resolve,reject)=>{
      const tx=db.transaction(IDB_STORE,'readonly'),req=tx.objectStore(IDB_STORE).get('root');
      req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);
    });
  }catch{}
  try{const legacy=localStorage.getItem(LEGACY_STORAGE_KEY);if(legacy)legacyData=JSON.parse(legacy);}catch{}
  if(legacyData && (!idbData || (legacyData.savedAt||0)>(idbData.savedAt||0))){
    savePersistedState(legacyData).catch(()=>{});return legacyData;
  }
  return idbData||null;
}

export async function savePersistedState(state) {
  state={...state,savedAt:Date.now()};
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(state, 'root');
      tx.onabort = () => reject(tx.error || new Error('Giao dịch lưu bị hủy'));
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
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(state));
      return { ok: true, fallback: true };
    } catch (e2) {
      return { ok: false, error: err?.message || e2?.message || 'Bộ nhớ trình duyệt đã đầy' };
    }
  }
}
