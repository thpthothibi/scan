import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  CircleAlert,
  Clipboard,
  Copy,
  CreditCard,
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileCheck,
  FilePlus,
  FileText,
  FileType,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Hash,
  Highlighter,
  House,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  Palette,
  PenTool,
  Plus,
  Presentation,
  Printer,
  RefreshCw,
  RotateCw,
  Scissors,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  SlidersVertical,
  Sparkles,
  Square,
  SquareCheckBig,
  Trash2,
  Upload,
  User,
  Volume2,
  VolumeX,
  Wifi,
  Wrench,
} from 'lucide-react';
import {
  ACCENTS,
  FILTERS,
  PDF_MARGINS,
  PDF_PAGE_SIZES,
  PDF_QUALITIES,
  copyToClipboard,
  downloadBlob,
  estimateDataUrlKB,
  formatDateTime,
  generateSampleDocument,
  uid,
} from './constants.js';
import { loadPersistedState, savePersistedState } from './utils/storage.js';
import {
  buildLongImageBlob,
  decodeImageFileToDataUrls,
  detectDocumentCorners,
  renderProcessedPage,
  splitBookSpreadDataUrl,
} from './utils/imageProcessing.js';
import { buildPdfBlob, buildWordBlob, estimatePdfSizeKB, importPdfFile } from './utils/pdfEngine.js';
import { recognizePageOcr } from './utils/ocrEngine.js';
import CropModal from './components/CropModal.jsx';
import CameraModal from './components/CameraModal.jsx';
import PdfToolsModal from './components/PdfToolsModal.jsx';
import PdfPreviewModal from './components/PdfPreviewModal.jsx';
import WirelessShareModal from './components/WirelessShareModal.jsx';
import {
  AnnotateModal,
  IdCardModal,
  PresentationModal,
  PrivacyModal,
  SettingsModal,
  SignatureModal,
  WatermarkModal,
} from './components/EditorModals.jsx';

export default function App() {
  const [appConfig, setAppConfig] = useState({
    brandName: 'Quét Văn Bản Pro',
    version: '4.0.0 · Scan Pro HD',
    accentId: 'blue',
    defaultQuality: 'uhd',
    defaultFilter: 'admin_pro',
    autoCrop: true,
    ocrLang: 'both',
  });

  const [hydrated, setHydrated] = useState(false);
  const [savedSignatures, setSavedSignatures] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [storageInfo, setStorageInfo] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [navTab, setNavTab] = useState('home');
  const [folders, setFolders] = useState([
    { id: 'all', name: 'Tất cả tài liệu' },
    { id: 'work', name: 'Hồ sơ công việc' },
    { id: 'personal', name: 'Giấy tờ cá nhân' },
  ]);
  const [activeFolder, setActiveFolder] = useState('all');
  const [documents, setDocuments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectDocsMode, setSelectDocsMode] = useState(false);
  const [selectedDocIds, setSelectedDocIds] = useState([]);

  const [activeDocId, setActiveDocId] = useState(null);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [sideTab, setSideTab] = useState('edit');
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [showOcrCompare, setShowOcrCompare] = useState(false);
  const [processingPage, setProcessingPage] = useState(false);
  const [adjustExpanded, setAdjustExpanded] = useState(false);
  const [adjustValues, setAdjustValues] = useState({ contrast: 0, brightness: 0, detail: 0 });

  // OCR settings (all wired to real preprocessing & Tesseract PSM)
  const [readingOrder, setReadingOrder] = useState('auto');
  const [layoutMode, setLayoutMode] = useState('auto');
  const [bilingualOcr, setBilingualOcr] = useState(false);
  const [ocrDeskew, setOcrDeskew] = useState(true);
  const [ocrNormalizeLight, setOcrNormalizeLight] = useState(true);
  const [ocrDenoise, setOcrDenoise] = useState(false);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatusText, setOcrStatusText] = useState('');
  const ocrCancelRef = useRef(false);

  // Export settings (CamScanner Pro PDF options)
  const [exportQuality, setExportQuality] = useState('uhd');
  const [exportCustomJpeg, setExportCustomJpeg] = useState(null);
  const [exportSizeMode, setExportSizeMode] = useState('a4');
  const [exportOrientation, setExportOrientation] = useState('auto');
  const [exportMarginPreset, setExportMarginPreset] = useState('none');
  const [exportFitMode, setExportFitMode] = useState('contain');
  const [exportPageNumbers, setExportPageNumbers] = useState(true);
  const [exportPageNumPos, setExportPageNumPos] = useState('bottom_right');
  const [exportPageNumFmt, setExportPageNumFmt] = useState('Trang {n} / {t}');
  const [exportHeader, setExportHeader] = useState('');
  const [exportFooter, setExportFooter] = useState('');
  const [exportPassword, setExportPassword] = useState('');
  const [showExportPass, setShowExportPass] = useState(false);
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [deepWordOcr, setDeepWordOcr] = useState(true);
  const [exportingWord, setExportingWord] = useState(false);

  // Modals & multi-select
  const [annotateTool, setAnnotateTool] = useState(null);
  const [presentationOpen, setPresentationOpen] = useState(false);
  const [multiPageMode, setMultiPageMode] = useState(false);
  const [selectedPageIndices, setSelectedPageIndices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState(1);
  const [exportResult, setExportResult] = useState(null);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [watermarkOpen, setWatermarkOpen] = useState(false);
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraInitialMode, setCameraInitialMode] = useState('single');
  const [pdfToolsOpen, setPdfToolsOpen] = useState(null);
  const [wirelessOpen, setWirelessOpen] = useState(false);
  const [initialReceiveCode, setInitialReceiveCode] = useState('');
  const [newFolderModal, setNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Real PDF import queue & progress
  const [pdfImportModal, setPdfImportModal] = useState(null); // { files: File[], fileName: string }
  const [pdfImportMode, setPdfImportMode] = useState('auto_optimize');
  const [pdfImporting, setPdfImporting] = useState(false);
  const [pdfImportProgress, setPdfImportProgress] = useState('');

  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);
  const backupInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const replaceImgRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 3600);
  }, []);

  const accent = useMemo(
    () => ACCENTS.find((a) => a.id === appConfig.accentId) || ACCENTS[0],
    [appConfig.accentId]
  );

  // Load state from IndexedDB (with legacy localStorage migration)
  useEffect(() => {
    let mounted = true;
    loadPersistedState().then((saved) => {
      if (!mounted) return;
      let hasDocs = false;
      if (saved) {
        if (saved.appConfig) {
          setAppConfig((prev) => ({ ...prev, ...saved.appConfig, version: '4.0.0 · Scan Pro HD' }));
          if (saved.appConfig.defaultQuality) setExportQuality(saved.appConfig.defaultQuality);
        }
        if (Array.isArray(saved.savedSignatures)) setSavedSignatures(saved.savedSignatures);
        if (Array.isArray(saved.folders) && saved.folders.length) setFolders(saved.folders);
        if (Array.isArray(saved.documents)) {
          setDocuments(saved.documents);
          hasDocs = true;
        }
      }
      if (!hasDocs) {
        const s1 = generateSampleDocument(1);
        const s2 = generateSampleDocument(2);
        const sampleDoc = {
          id: uid('doc'),
          title: 'Kế hoạch số hóa hồ sơ 2026 (Mẫu)',
          folderId: 'work',
          createdAt: Date.now() - 3600 * 1000,
          updatedAt: Date.now() - 600 * 1000,
          pages: [
            {
              id: uid('pg'),
              originalUrl: s1.dataUrl,
              processedUrl: s1.dataUrl,
              filter: 'original',
              filterIntensity: 'medium',
              flattenBook: false,
              rotation: 0,
              pageSize: 'a4',
              adjustments: { contrast: 0, brightness: 0, detail: 0 },
              corners: [
                { x: 0, y: 0 },
                { x: 1, y: 0 },
                { x: 1, y: 1 },
                { x: 0, y: 1 },
              ],
              ocrText: s1.sampleOcr,
              ocrLines: [],
              prevOcrText: '',
              sampleOcr: s1.sampleOcr,
            },
            {
              id: uid('pg'),
              originalUrl: s2.dataUrl,
              processedUrl: s2.dataUrl,
              filter: 'original',
              filterIntensity: 'medium',
              flattenBook: false,
              rotation: 0,
              pageSize: 'a4',
              adjustments: { contrast: 0, brightness: 0, detail: 0 },
              corners: [
                { x: 0, y: 0 },
                { x: 1, y: 0 },
                { x: 1, y: 1 },
                { x: 0, y: 1 },
              ],
              ocrText: s2.sampleOcr,
              ocrLines: [],
              prevOcrText: '',
              sampleOcr: s2.sampleOcr,
            },
          ],
        };
        setDocuments([sampleDoc]);
      }
      setHydrated(true);
    });

    // Check URL query parameter `?receive=123456` from QR scan
    try {
      const params = new URLSearchParams(window.location.search);
      const recv = params.get('receive');
      if (recv && /^\d{6}$/.test(recv.trim())) {
        setInitialReceiveCode(recv.trim());
        setWirelessOpen(true);
      }
    } catch {}

    return () => {
      mounted = false;
    };
  }, []);

  // Save state to IndexedDB whenever state changes
  useEffect(() => {
    if (!hydrated) return;
    savePersistedState({
      appConfig,
      folders,
      savedSignatures,
      documents,
    }).then((res) => {
      if (!res.ok) {
        showToast('CẢNH BÁO: Chưa lưu được toàn bộ hồ sơ. Hãy sao lưu ngay trước khi đóng trang.');
      }
    });
  }, [hydrated, appConfig, folders, savedSignatures, documents, showToast]);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage
        .estimate()
        .then(({ usage = 0, quota = 0 }) => {
          const usedMB = (usage / 1048576).toFixed(1);
          const quotaGB = (quota / (1024 * 1024 * 1024)).toFixed(1);
          setStorageInfo(`đang dùng ${usedMB} MB / khoảng ${quotaGB} GB khả dụng`);
        })
        .catch(() => {});
    }
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, [documents.length]);

  const handleInstallPwa = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      try {
        await installPrompt.userChoice;
      } catch {}
      setInstallPrompt(null);
    } else {
      showToast('Mở menu trình duyệt (⋮ hoặc Chia sẻ) và chọn "Thêm vào màn hình chính" để cài như app.');
    }
  };

  const activeDoc = useMemo(() => documents.find((d) => d.id === activeDocId) || null, [documents, activeDocId]);
  const activePage = activeDoc?.pages[activePageIdx] || null;

  useEffect(() => {
    if (activePage) {
      setAdjustValues(activePage.adjustments || { contrast: 0, brightness: 0, detail: 0 });
    }
  }, [activePage?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const addOrAppendPages = useCallback(
    (newPages, defaultTitle = 'Bản quét', options = {}) => {
      if (!newPages.length) return;
      if (activeDocId && !options.forceNewDoc) {
        setDocuments((prev) =>
          prev.map((d) =>
            d.id === activeDocId ? { ...d, pages: [...d.pages, ...newPages], updatedAt: Date.now() } : d
          )
        );
        showToast(`Đã thêm ${newPages.length} trang vào tài liệu hiện tại.`);
      } else {
        const newDoc = {
          id: uid('doc'),
          title: options.exactTitle || `${defaultTitle} ${formatDateTime(Date.now()).slice(0, 10)}`,
          folderId: activeFolder === 'all' ? 'work' : activeFolder,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          pages: newPages,
        };
        setDocuments((prev) => [newDoc, ...prev]);
        setActiveDocId(newDoc.id);
        setActivePageIdx(0);
        setSideTab('edit');
        if (options.openCrop) {
          setCropOpen(true);
        }
        showToast(options.toastMsg || `Đã nạp và căn chuẩn (${newPages.length} trang).`);
      }
    },
    [activeDocId, activeFolder, showToast]
  );

  const handleIncomingFiles = async (fileList) => {
    const arr = Array.from(fileList || []);
    if (!arr.length) return;

    const pdfFiles = arr.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    const imgFiles = arr.filter((f) => !pdfFiles.includes(f));

    if (pdfFiles.length > 0) {
      setPdfImportModal({
        files: pdfFiles,
        fileName: pdfFiles.length === 1 ? pdfFiles[0].name : `${pdfFiles.length} tệp PDF`,
      });
    }

    if (imgFiles.length > 0) {
      setProcessingPage(true);
      try {
        const rawUrls = [];
        for (const f of imgFiles) {
          const decoded = await decodeImageFileToDataUrls(f);
          rawUrls.push(...decoded);
        }
        const builtPages = [];
        for (const url of rawUrls) {
          let page = {
            id: uid('pg'),
            originalUrl: url,
            processedUrl: url,
            filter: appConfig.defaultFilter || 'admin_pro',
            filterIntensity: 'medium',
            flattenBook: appConfig.autoCrop !== false,
            rotation: 0,
            pageSize: 'a4',
            adjustments: { contrast: 0, brightness: 0, detail: 20 },
            corners: [
              { x: 0, y: 0 },
              { x: 1, y: 0 },
              { x: 1, y: 1 },
              { x: 0, y: 1 },
            ],
            ocrText: '',
            ocrLines: [],
            prevOcrText: '',
          };
          try {
            if (appConfig.autoCrop !== false) {
              const det = await detectDocumentCorners(url);
              page = { ...page, corners: det.corners, cropDetected:det.detected, flattenBook: true, pageSize: 'a4' };
            }
            const img=new Image();img.src=url;await img.decode();page.sourceWidth=img.naturalWidth;page.sourceHeight=img.naturalHeight;
            const rendered = await renderProcessedPage(page, 1600);
            page.processedUrl = rendered.toDataURL('image/jpeg', 0.92);
          } catch {}
          builtPages.push(page);
        }
        if (builtPages.length) {
          addOrAppendPages(builtPages, imgFiles[0].name.replace(/\.[^.]+$/, ''));
        }
      } catch (err) {
        showToast('Không thể đọc ảnh: ' + (err?.message || 'Vui lòng chọn JPG, PNG, WEBP, TIFF, HEIC hoặc PDF.'));
      } finally {
        setProcessingPage(false);
      }
    }
  };

  const handleConfirmPdfImport = async () => {
    if (!pdfImportModal || !pdfImportModal.files?.length || pdfImporting) return;
    setPdfImporting(true);
    setPdfImportProgress('Đang khởi tạo bộ đọc PDF...');
    try {
      const allPages = [];
      for (let fIdx = 0; fIdx < pdfImportModal.files.length; fIdx++) {
        const file = pdfImportModal.files[fIdx];
        const pages = await importPdfFile(file, {
          mode: pdfImportMode,
          defaultFilter: appConfig.defaultFilter,
          onProgress: (cur, total) => {
            setPdfImportProgress(`Đang dựng trang ${cur} / ${total} (${file.name})...`);
          },
        });
        allPages.push(...pages);
      }
      const firstTitle = pdfImportModal.files[0].name.replace(/\.pdf$/i, '');
      const hasEmbeddedText = allPages.some((p) => (p.ocrText || '').trim().length > 0);
      setPdfImportModal(null);
      addOrAppendPages(allPages, firstTitle, {
        exactTitle: firstTitle,
        openCrop: pdfImportMode === 'custom',
        toastMsg: hasEmbeddedText
          ? `Đã nhập thật ${allPages.length} trang PDF & trích xuất sẵn lớp chữ gốc!`
          : `Đã nhập thật ${allPages.length} trang từ tệp PDF!`,
      });
    } catch (err) {
      showToast('Không thể đọc tệp PDF: ' + (err?.message || 'Kiểm tra kết nối hoặc tệp PDF'));
    } finally {
      setPdfImporting(false);
      setPdfImportProgress('');
    }
  };

  const handleFileChange = (e) => {
    const files = e.target.files;
    if (files && files.length) handleIncomingFiles(files);
    e.target.value = '';
  };

  // Global Ctrl+V clipboard image paste
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imgItems = Array.from(items).filter((it) => it.type.startsWith('image/'));
      if (!imgItems.length) return;
      e.preventDefault();
      const files = imgItems.map((it) => it.getAsFile()).filter(Boolean);
      if (files.length) handleIncomingFiles(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDocId, activeFolder, appConfig.defaultFilter, appConfig.autoCrop]);

  const handlePasteButton = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            const file = new File([blob], 'Clipboard.png', { type: imgType });
            await handleIncomingFiles([file]);
            return;
          }
        }
      }
      showToast('Nhấn Ctrl+V (hoặc Cmd+V) để dán ảnh trực tiếp từ bộ nhớ tạm.');
    } catch {
      showToast('Nhấn Ctrl+V (hoặc Cmd+V) để dán ảnh trực tiếp vào trang.');
    }
  };

  const updateActivePage = async (patch, reRender = true) => {
    if (!activeDoc || !activePage) return;
    const invalidateOcr = ['corners','rotation','annotationUrl','originalUrl'].some(k=>Object.hasOwn(patch,k));
    const updated = { ...activePage, ...patch, ...(invalidateOcr ? {ocrText:'',ocrLines:[],prevOcrText:'',sampleOcr:''}: {}) };
    if (reRender) {
      setProcessingPage(true);
      try {
        const cv = await renderProcessedPage(updated, 1600);
        updated.processedUrl = cv.toDataURL('image/jpeg', 0.9);
      } catch {
      } finally {
        setProcessingPage(false);
      }
    }
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== activeDoc.id) return d;
        const pages = d.pages.map((p, i) => (i === activePageIdx ? updated : p));
        return { ...d, pages, updatedAt: Date.now() };
      })
    );
  };

  const applyFilterAllPages = async () => {
    if (!activeDoc || !activePage) return;
    setProcessingPage(true);
    try {
      const nextPages = [];
      for (const pg of activeDoc.pages) {
        const updated = {
          ...pg,
          filter: activePage.filter,
          filterIntensity: activePage.filterIntensity,
          flattenBook: activePage.flattenBook,
        };
        const cv = await renderProcessedPage(updated, 1600);
        nextPages.push({ ...updated, processedUrl: cv.toDataURL('image/jpeg', 0.9) });
      }
      setDocuments((prev) =>
        prev.map((d) => (d.id === activeDoc.id ? { ...d, pages: nextPages, updatedAt: Date.now() } : d))
      );
      showToast(`Đã áp dụng bộ màu cho tất cả ${nextPages.length} trang.`);
    } finally {
      setProcessingPage(false);
    }
  };

  const moveActivePage = (dir) => {
    if (!activeDoc) return;
    const target = activePageIdx + dir;
    if (target < 0 || target >= activeDoc.pages.length) return;
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== activeDoc.id) return d;
        const pages = [...d.pages];
        [pages[activePageIdx], pages[target]] = [pages[target], pages[activePageIdx]];
        return { ...d, pages, updatedAt: Date.now() };
      })
    );
    setActivePageIdx(target);
  };

  const duplicateActivePage = () => {
    if (!activeDoc || !activePage) return;
    const copy = { ...activePage, id: uid('pg') };
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== activeDoc.id) return d;
        const pages = [...d.pages];
        pages.splice(activePageIdx + 1, 0, copy);
        return { ...d, pages, updatedAt: Date.now() };
      })
    );
    setActivePageIdx(activePageIdx + 1);
    showToast('Đã nhân bản trang hiện tại.');
  };

  const handleReplaceImage = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f || !activeDoc || !activePage) return;
    try {
      const urls = await decodeImageFileToDataUrls(f);
      if (!urls[0]) return;
      const det = await detectDocumentCorners(urls[0]);
      await updateActivePage({
        originalUrl: urls[0],
        corners: det.corners,
        flattenBook: true,
        pageSize: 'a4',
      });
      showToast('Đã thay thế ảnh trang và tự động căn chuẩn A4.');
    } catch (err) {
      showToast('Không đọc được ảnh thay thế: ' + (err?.message || 'Lỗi'));
    }
  };

  const rotateSelectedPages = async () => {
    if (!activeDoc || !selectedPageIndices.length) return;
    setProcessingPage(true);
    try {
      const nextPages = [];
      for (let i = 0; i < activeDoc.pages.length; i++) {
        const pg = activeDoc.pages[i];
        if (selectedPageIndices.includes(i)) {
          const rotated = { ...pg, rotation: ((pg.rotation || 0) + 90) % 360 };
          const cv = await renderProcessedPage(rotated, 1600);
          nextPages.push({ ...rotated, processedUrl: cv.toDataURL('image/jpeg', 0.92) });
        } else {
          nextPages.push(pg);
        }
      }
      setDocuments((prev) =>
        prev.map((d) => (d.id === activeDoc.id ? { ...d, pages: nextPages, updatedAt: Date.now() } : d))
      );
      showToast(`Đã xoay 90° cho ${selectedPageIndices.length} trang đã chọn.`);
    } finally {
      setProcessingPage(false);
    }
  };

  const combineSelectedPagesOnA4 = async () => {
    if (!activeDoc || selectedPageIndices.length < 2) {
      showToast('Hãy chọn ít nhất 2 trang để ghép vào chung 1 trang A4.');
      return;
    }
    setProcessingPage(true);
    try {
      const chosen = [...selectedPageIndices]
        .sort((a, b) => a - b)
        .map((i) => activeDoc.pages[i])
        .filter(Boolean);
      const count = chosen.length;
      const cols = count <= 2 ? 1 : 2;
      const rows = Math.ceil(count / cols);
      const cv = document.createElement('canvas');
      cv.width = 1240;
      cv.height = 1754;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      const pad = 28;
      const cellW = (cv.width - pad * (cols + 1)) / cols;
      const cellH = (cv.height - pad * (rows + 1)) / rows;
      for (let i = 0; i < chosen.length; i++) {
        const pgCv = await renderProcessedPage(chosen[i], 1100);
        const c = i % cols;
        const r = Math.floor(i / cols);
        const x = pad + c * (cellW + pad);
        const y = pad + r * (cellH + pad);
        const ratio = Math.min(cellW / pgCv.width, cellH / pgCv.height);
        const dw = pgCv.width * ratio;
        const dh = pgCv.height * ratio;
        ctx.drawImage(pgCv, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
      }
      const dataUrl = cv.toDataURL('image/jpeg', 0.92);
      const combinedPage = {
        id: uid('pg'),
        originalUrl: dataUrl,
        processedUrl: dataUrl,
        filter: 'original',
        filterIntensity: 'medium',
        flattenBook: false,
        rotation: 0,
        pageSize: 'a4',
        adjustments: { contrast: 0, brightness: 0, detail: 0 },
        corners: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 0, y: 1 },
        ],
        ocrText: chosen
          .map((p) => p.ocrText || '')
          .filter(Boolean)
          .join('\n\n'),
        ocrLines: [],
        prevOcrText: '',
      };
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === activeDoc.id ? { ...d, pages: [...d.pages, combinedPage], updatedAt: Date.now() } : d
        )
      );
      setActivePageIdx(activeDoc.pages.length);
      setMultiPageMode(false);
      setSelectedPageIndices([]);
      showToast(`Đã ghép ${chosen.length} trang vào 1 trang A4 mới!`);
    } finally {
      setProcessingPage(false);
    }
  };

  const deleteSelectedPages = () => {
    if (!activeDoc || !selectedPageIndices.length) return;
    if (selectedPageIndices.length >= activeDoc.pages.length) {
      showToast('Cần giữ lại ít nhất 1 trang trong tài liệu.');
      return;
    }
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== activeDoc.id) return d;
        const pages = d.pages.filter((_, i) => !selectedPageIndices.includes(i));
        return { ...d, pages, updatedAt: Date.now() };
      })
    );
    setActivePageIdx(0);
    setMultiPageMode(false);
    setSelectedPageIndices([]);
    showToast('Đã xóa các trang đã chọn.');
  };

  const deleteCurrentPage = () => {
    if (!activeDoc) return;
    if (activeDoc.pages.length <= 1) {
      showToast('Tài liệu cần giữ lại ít nhất 1 trang.');
      return;
    }
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== activeDoc.id) return d;
        const pages = d.pages.filter((_, i) => i !== activePageIdx);
        return { ...d, pages, updatedAt: Date.now() };
      })
    );
    setActivePageIdx((i) => Math.max(0, i - 1));
    showToast('Đã xóa trang khỏi tài liệu.');
  };

  const getActiveOcrLang = () =>
    bilingualOcr || appConfig.ocrLang === 'both' ? 'vie+eng' : appConfig.ocrLang === 'eng' ? 'eng' : 'vie';

  const runPageOcr = async (mode = 'fast') => {
    if (!activePage || ocrRunning) return;
    setOcrRunning(true);
    setOcrProgress(5);
    ocrCancelRef.current = false;
    const prevText = activePage.ocrText || '';
    try {
      const res = await recognizePageOcr(activePage, {
        mode,
        lang: getActiveOcrLang(),
        layoutMode,
        readingOrder,
        deskew: ocrDeskew,
        normalizeLight: ocrNormalizeLight,
        denoise: ocrDenoise,
        onProgress: setOcrProgress,
        onStatus: setOcrStatusText,
        isCancelled: () => ocrCancelRef.current,
      });
      if (ocrCancelRef.current || !res) return;
      await updateActivePage(
        {
          prevOcrText: prevText,
          ocrText: res.text || activePage.sampleOcr || '(Không phát hiện chữ rõ nét trên ảnh này)',
          ocrLines: res.ocrLines || [],
        },
        false
      );
      showToast(mode === 'deep' ? 'Đã hoàn tất đọc kỹ văn bản & định vị dòng!' : 'Đã hoàn tất nhận dạng văn bản!');
    } catch {
      if (ocrCancelRef.current) return;
      const fallbackText =
        activePage.sampleOcr ||
        prevText ||
        '[Chế độ ngoại tuyến] Không thể tải gói ngôn ngữ OCR từ mạng. Bạn có thể nhập hoặc dán văn bản trực tiếp vào ô này để xuất Word / PDF tìm kiếm.';
      await updateActivePage({ prevOcrText: prevText, ocrText: fallbackText }, false);
      showToast(
        activePage.sampleOcr
          ? 'Đã trích xuất văn bản trang mẫu thành công.'
          : 'Không kết nối được gói OCR trực tuyến — bạn có thể soạn thảo trực tiếp.'
      );
    } finally {
      setOcrRunning(false);
      setOcrProgress(0);
      setOcrStatusText('');
    }
  };

  const runAllPagesOcr = async (mode = 'deep') => {
    if (!activeDoc || ocrRunning) return;
    setOcrRunning(true);
    setOcrProgress(4);
    ocrCancelRef.current = false;
    const total = activeDoc.pages.length;
    const lang = getActiveOcrLang();
    const updatedPages = [...activeDoc.pages];
    try {
      for (let i = 0; i < total; i++) {
        if (ocrCancelRef.current) break;
        const pg = updatedPages[i];
        const res = await recognizePageOcr(pg, {
          mode,
          lang,
          layoutMode,
          readingOrder,
          deskew: ocrDeskew,
          normalizeLight: ocrNormalizeLight,
          denoise: ocrDenoise,
          onProgress: (p) => setOcrProgress(Math.round(((i + p / 100) / total) * 100)),
          onStatus: (st) => setOcrStatusText(`[Trang ${i + 1}/${total}] ${st}`),
          isCancelled: () => ocrCancelRef.current,
        });
        if (ocrCancelRef.current || !res) break;
        updatedPages[i] = {
          ...pg,
          prevOcrText: pg.ocrText || '',
          ocrText: res.text || pg.sampleOcr || pg.ocrText || '',
          ocrLines: res.ocrLines || [],
        };
      }
      if (!ocrCancelRef.current) {
        setDocuments((prev) =>
          prev.map((d) => (d.id === activeDoc.id ? { ...d, pages: updatedPages, updatedAt: Date.now() } : d))
        );
        showToast(`Đã đọc chữ xong toàn bộ ${total} trang!`);
      }
    } catch {
      showToast('Không kết nối được CDN OCR cho toàn bộ trang.');
    } finally {
      setOcrRunning(false);
      setOcrProgress(0);
      setOcrStatusText('');
    }
  };

  const handleExport = async (format) => {
    if (!activeDoc) return;
    try {
      const safeName =
        activeDoc.title
          .replace(/[^\p{L}\p{N}\s_-]/gu, '')
          .trim()
          .replace(/\s+/g, '_') || 'Tai_lieu';

      if (format === 'word') {
        let pagesForWord = activeDoc.pages;
        // Real implementation for deepWordOcr checkbox: automatically run deep OCR on unrecognized pages before Word export
        if (deepWordOcr && pagesForWord.some((p) => !(p.ocrText || '').trim())) {
          setExportingWord(true);
          showToast('Đang đọc kỹ tiếng Việt các trang chưa nhận dạng trước khi xuất Word...');
          const nextPages = [...pagesForWord];
          const lang = getActiveOcrLang();
          for (let i = 0; i < nextPages.length; i++) {
            if (!(nextPages[i].ocrText || '').trim()) {
              try {
                const res = await recognizePageOcr(nextPages[i], {
                  mode: 'deep',
                  lang,
                  layoutMode,
                  readingOrder,
                  deskew: ocrDeskew,
                  normalizeLight: ocrNormalizeLight,
                  denoise: ocrDenoise,
                });
                if (res && res.text) {
                  nextPages[i] = { ...nextPages[i], ocrText: res.text, ocrLines: res.ocrLines || [] };
                }
              } catch {}
            }
          }
          pagesForWord = nextPages;
          setDocuments((prev) =>
            prev.map((d) => (d.id === activeDoc.id ? { ...d, pages: nextPages, updatedAt: Date.now() } : d))
          );
          setExportingWord(false);
        }

        const blob = await buildWordBlob(activeDoc.title, pagesForWord, readingOrder);
        setExportResult({
          blob,
          filename: `${safeName}.docx`,
          pageCount: pagesForWord.length,
          format: 'Word (.docx)',
        });
      } else if (format === 'txt') {
        const txt = activeDoc.pages
          .map((p, idx) => `=== TRANG ${idx + 1} ===\n${p.annotationUrl ? '[Trang có chú thích/che thông tin — không xuất lớp chữ cũ]' : (p.ocrText || '').trim()}`)
          .join('\n\n');
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        setExportResult({
          blob,
          filename: `${safeName}.txt`,
          pageCount: activeDoc.pages.length,
          format: 'Văn bản thuần (.txt)',
        });
      } else if (format === 'long_jpg') {
        const blob = await buildLongImageBlob(activeDoc.pages, { targetWidth: 1240, jpegQuality: 0.88 });
        setExportResult({
          blob,
          filename: `${safeName}_anh_dai.jpg`,
          pageCount: activeDoc.pages.length,
          format: 'Ảnh dài liền mạch (.jpg)',
        });
      } else if (format === 'jpg' && activePage) {
        const cv = await renderProcessedPage(activePage, 2400);
        const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.94));
        setExportResult({
          blob,
          filename: `${safeName}_trang_${activePageIdx + 1}.jpg`,
          pageCount: 1,
          format: 'Ảnh JPG chất lượng cao',
        });
      } else {
        const isSearchable = format === 'searchable_pdf';
        const blob = await buildPdfBlob(activeDoc.pages, {
          title: activeDoc.title,
          qualityId: exportQuality,
          customJpegQuality: exportCustomJpeg,
          pdfSizeMode: exportSizeMode,
          orientation: exportOrientation,
          marginPreset: exportMarginPreset,
          fitMode: exportFitMode,
          searchable: isSearchable,
          includePageNumbers: exportPageNumbers,
          pageNumberPos: exportPageNumPos,
          pageNumberFormat: exportPageNumFmt,
          headerText: exportHeader,
          footerText: exportFooter,
          password: exportPassword,
        });
        const hasPass = exportPassword.trim().length > 0;
        setExportResult({
          blob,
          filename: `${safeName}${isSearchable ? '_OCR' : ''}${hasPass ? '_baomat' : ''}.pdf`,
          pageCount: activeDoc.pages.length,
          format: `${isSearchable ? 'PDF có thể tìm kiếm (Tiếng Việt)' : 'PDF ảnh'}${hasPass ? ' · RC4 128-bit (cũ)' : ''}`,
        });
      }
    } catch (err) {
      setExportingWord(false);
      showToast('Lỗi xuất tệp: ' + (err?.message || 'Thử lại sau'));
    }
  };

  const toggleSpeak = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      showToast('Trình duyệt hiện tại không hỗ trợ tính năng Đọc to.');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = (activePage?.ocrText || '').trim();
    if (!text) {
      showToast('Chưa có văn bản nhận dạng để đọc to. Hãy nhấn "Đọc chữ trang này" trước.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'vi-VN';
    utter.rate = speechRate;
    const viVoice = window.speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().includes('vi'));
    if (viVoice) utter.voice = viVoice;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [activeDocId, activePageIdx]);

  const handlePrintNUp = async (perSheet = 2) => {
    if (!activeDoc || !activeDoc.pages.length) return;
    try {
      const sheets = [];
      for (let i = 0; i < activeDoc.pages.length; i += perSheet) {
        const group = activeDoc.pages.slice(i, i + perSheet);
        const cv = document.createElement('canvas');
        cv.width = perSheet === 2 ? 1754 : 1240;
        cv.height = perSheet === 2 ? 1240 : 1754;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cv.width, cv.height);
        const cols = 2;
        const rows = perSheet === 2 ? 1 : 2;
        const pad = 28;
        const cellW = (cv.width - pad * (cols + 1)) / cols;
        const cellH = (cv.height - pad * (rows + 1)) / rows;
        for (let k = 0; k < group.length; k++) {
          const pgCv = await renderProcessedPage(group[k], 1200);
          const c = k % cols;
          const r = Math.floor(k / cols);
          const x = pad + c * (cellW + pad);
          const y = pad + r * (cellH + pad);
          const ratio = Math.min(cellW / pgCv.width, cellH / pgCv.height);
          const dw = pgCv.width * ratio;
          const dh = pgCv.height * ratio;
          ctx.drawImage(pgCv, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
        }
        sheets.push({
          originalUrl: cv.toDataURL('image/jpeg', 0.9),
          filter: 'original',
          rotation: 0,
          pageSize: 'original',
          adjustments: { contrast: 0, brightness: 0, detail: 0 },
        });
      }
      const safeName =
        activeDoc.title
          .replace(/[^\p{L}\p{N}\s_-]/gu, '')
          .trim()
          .replace(/\s+/g, '_') || 'Tai_lieu';
      const blob = await buildPdfBlob(sheets, {
        qualityId: exportQuality,
        pdfSizeMode: 'a4',
        searchable: false,
        includePageNumbers: exportPageNumbers,
        headerText: exportHeader,
        footerText: exportFooter,
      });
      setExportResult({
        blob,
        filename: `${safeName}_in_${perSheet}_trang_1_to.pdf`,
        pageCount: sheets.length,
        format: `PDF in ghép ${perSheet} trang/tờ`,
      });
    } catch (err) {
      showToast('Không thể tạo bản in ghép: ' + (err?.message || 'Lỗi'));
    }
  };

  const handleSaveDocCopy = () => {
    if (!activeDoc) return;
    const copy = {
      ...activeDoc,
      id: uid('doc'),
      title: `${activeDoc.title} (Bản sao)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      pages: activeDoc.pages.map((p) => ({ ...p, id: uid('pg') })),
    };
    setDocuments((prev) => [copy, ...prev]);
    setActiveDocId(copy.id);
    showToast('Đã lưu một bản sao tài liệu mới.');
  };

  const handleCreateFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;
    const f = { id: uid('fld'), name };
    setFolders((prev) => [...prev, f]);
    setActiveFolder(f.id);
    setNewFolderName('');
    setNewFolderModal(false);
    showToast(`Đã tạo thư mục "${name}".`);
  };

  const handleDeleteSelectedDocs = () => {
    if (!selectedDocIds.length) return;
    setDocuments((prev) => prev.filter((d) => !selectedDocIds.includes(d.id)));
    showToast(`Đã xóa ${selectedDocIds.length} tài liệu.`);
    setSelectedDocIds([]);
    setSelectDocsMode(false);
  };

  const filteredDocs = useMemo(
    () =>
      documents.filter((d) => {
        const matchFolder = activeFolder === 'all' || d.folderId === activeFolder;
        const q = searchQuery.trim().toLowerCase();
        const matchSearch =
          !q ||
          d.title.toLowerCase().includes(q) ||
          d.pages.some((p) => (p.ocrText || '').toLowerCase().includes(q));
        return matchFolder && matchSearch;
      }),
    [documents, activeFolder, searchQuery]
  );

  const estimatedKB = useMemo(
    () =>
      documents.reduce(
        (sum, d) => sum + d.pages.reduce((ps, p) => ps + estimateDataUrlKB(p.processedUrl || p.originalUrl), 0),
        0
      ),
    [documents]
  );

  // ================= DOCUMENT EDITOR VIEW =================
  if (activeDoc && activePage) {
    const displayImgUrl = compareOriginal ? activePage.originalUrl : activePage.processedUrl || activePage.originalUrl;

    return (
      <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,.heic,.heif,.tif,.tiff,.pdf,application/pdf"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={replaceImgRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,.heic,.heif,.tif,.tiff"
          onChange={handleReplaceImage}
          className="hidden"
        />

        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5 shadow-sm sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              onClick={() => setActiveDocId(null)}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Về bản đã lưu</span>
            </button>
            <input
              type="text"
              value={activeDoc.title}
              onChange={(e) => {
                const val = e.target.value;
                setDocuments((prev) =>
                  prev.map((d) => (d.id === activeDoc.id ? { ...d, title: val, updatedAt: Date.now() } : d))
                );
              }}
              className="min-w-0 flex-1 truncate rounded-lg border border-transparent px-2 py-1 text-sm font-semibold text-slate-900 hover:border-slate-200 focus:border-blue-500 focus:bg-slate-50 focus:outline-none sm:max-w-sm"
            />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setPresentationOpen(true)}
              className="flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 sm:text-sm"
              title="Trình chiếu toàn màn hình kèm thanh bút vẽ"
            >
              <Presentation className="h-4 w-4" />
              <span className="hidden sm:inline">Trình chiếu</span>
            </button>
            <button
              onClick={handleSaveDocCopy}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
            >
              Lưu bản sao
            </button>
            <button
              onClick={() => setWirelessOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              title="Chia sẻ không dây & Mã QR"
            >
              <Wifi className="h-4 w-4" />
            </button>
            <button
              onClick={async () => {
                setProcessingPage(true);
                try {
                  const next = [];
                  for (const pg of activeDoc.pages) {
                    const det = await detectDocumentCorners(pg.originalUrl);
                    const updated = {
                      ...pg,
                      corners: det.detected ? det.corners : pg.corners,
                      cropDetected:det.detected, ocrText:'',ocrLines:[],prevOcrText:'',
                      pageSize: 'a4',
                      flattenBook: true,
                      filter: pg.filter === 'original' ? 'magic' : pg.filter,
                    };
                    const cv = await renderProcessedPage(updated, 1600);
                    next.push({ ...updated, processedUrl: cv.toDataURL('image/jpeg', 0.92) });
                  }
                  setDocuments((prev) =>
                    prev.map((d) => (d.id === activeDoc.id ? { ...d, pages: next, updatedAt: Date.now() } : d))
                  );
                  showToast('Đã xử lý A4. '+next.filter(p=>p.cropDetected===false).length+' trang cần kiểm tra/cắt góc thủ công.');
                } finally {
                  setProcessingPage(false);
                }
              }}
              className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 sm:text-sm"
              title="Tự động nhận diện 4 góc & làm phẳng toàn bộ tài liệu sang chuẩn A4"
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">Tự căn A4</span>
            </button>
            <button
              onClick={() => {
                const hasOcr = activeDoc.pages.some((p) => (p.ocrText || '').trim().length > 0);
                handleExport(hasOcr ? 'searchable_pdf' : 'image_pdf');
              }}
              style={{ backgroundColor: accent.primary }}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-90 sm:text-sm"
            >
              <Download className="h-4 w-4" />
              Tải PDF A4
            </button>
          </div>
        </header>

        <div className="flex flex-1 flex-col lg:flex-row">
          <div className="flex flex-1 flex-col items-center justify-between p-3 sm:p-5">
            {(activePage.sourceWidth || activePage.cropDetected===false) && <div className="mb-2 flex flex-wrap items-center justify-center gap-2 text-xs">
              {activePage.sourceWidth && <span className="rounded-md bg-white border border-slate-200 px-2 py-1 text-slate-600">Ảnh nguồn {activePage.sourceWidth} × {activePage.sourceHeight} px · {(activePage.sourceWidth*activePage.sourceHeight/1e6).toFixed(1)} MP</span>}
              {activePage.cropDetected===false && <button onClick={()=>setCropOpen(true)} className="rounded-md bg-amber-100 px-2 py-1 text-amber-900">Chưa chắc chắn 4 góc — kiểm tra cắt giấy</button>}
            </div>}

            <div className="mb-3 flex w-full max-w-2xl flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-600">
                Trang {activePageIdx + 1} / {activeDoc.pages.length} · Bộ màu:{' '}
                <span className="font-semibold text-slate-900">
                  {FILTERS.find((f) => f.id === activePage.filter)?.name || 'Gốc'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onMouseDown={() => setCompareOriginal(true)}
                  onMouseUp={() => setCompareOriginal(false)}
                  onMouseLeave={() => setCompareOriginal(false)}
                  onClick={() => setCompareOriginal((v) => !v)}
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    compareOriginal
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {compareOriginal ? 'Đang xem ảnh gốc' : 'So với ảnh gốc'}
                </button>
                <button
                  onClick={() => setZoomOpen(true)}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Search className="h-3.5 w-3.5" />
                  Phóng to
                </button>
              </div>
            </div>

            <div className="relative flex w-full max-w-2xl flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-slate-200/70 p-4">
              {processingPage && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/60 backdrop-blur-[1px]">
                  <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    Đang xử lý ảnh trang...
                  </div>
                </div>
              )}
              <img
                src={displayImgUrl}
                alt={`Trang ${activePageIdx + 1}`}
                className="max-h-[54vh] max-w-full rounded-lg bg-white object-contain shadow-md lg:max-h-[64vh]"
              />
            </div>

            <div className="mt-3 flex w-full max-w-2xl flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setMultiPageMode((v) => !v);
                    setSelectedPageIndices([]);
                  }}
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold transition ${
                    multiPageMode
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  {multiPageMode ? `Xong (${selectedPageIndices.length} trang)` : 'Chọn nhiều trang'}
                </button>
                {multiPageMode && (
                  <button
                    onClick={() =>
                      setSelectedPageIndices(
                        selectedPageIndices.length === activeDoc.pages.length
                          ? []
                          : activeDoc.pages.map((_, idx) => idx)
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-600 hover:bg-slate-50"
                  >
                    {selectedPageIndices.length === activeDoc.pages.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                  </button>
                )}
              </div>
              {multiPageMode && selectedPageIndices.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={rotateSelectedPages}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Xoay 90°
                  </button>
                  <button
                    onClick={combineSelectedPagesOnA4}
                    className="rounded-lg bg-blue-600 px-2.5 py-1 font-semibold text-white hover:bg-blue-500"
                  >
                    Ghép chung 1 trang A4
                  </button>
                  <button
                    onClick={deleteSelectedPages}
                    className="rounded-lg bg-rose-50 px-2 py-1 font-semibold text-rose-600 hover:bg-rose-100"
                  >
                    Xóa ({selectedPageIndices.length})
                  </button>
                </div>
              )}
            </div>

            <div className="mt-1.5 flex w-full max-w-2xl items-center gap-2 overflow-x-auto py-1">
              {activeDoc.pages.map((pg, idx) => {
                const isSelected = selectedPageIndices.includes(idx);
                return (
                  <button
                    key={pg.id}
                    onClick={() => {
                      if (multiPageMode) {
                        setSelectedPageIndices((prev) =>
                          prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                        );
                      } else {
                        setActivePageIdx(idx);
                      }
                    }}
                    className={`relative flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 bg-white transition ${
                      multiPageMode
                        ? isSelected
                          ? 'border-emerald-600 ring-2 ring-emerald-200'
                          : 'border-slate-200 opacity-70'
                        : idx === activePageIdx
                        ? 'border-blue-600 ring-2 ring-blue-200'
                        : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={pg.processedUrl || pg.originalUrl} alt={`Trang ${idx + 1}`} className="h-full w-full object-cover" />
                    {multiPageMode && (
                      <span
                        className={`absolute left-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                          isSelected ? 'bg-emerald-600 text-white' : 'bg-white/90 text-slate-500'
                        }`}
                      >
                        {isSelected ? '✓' : ''}
                      </span>
                    )}
                    <span className="absolute bottom-0 right-0 rounded-tl bg-slate-900/75 px-1 text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                  </button>
                );
              })}
              <button
                onClick={() => setCameraOpen(true)}
                className="flex h-16 w-12 shrink-0 flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-white text-slate-500 hover:border-blue-400 hover:text-blue-600"
                title="Quét thêm trang"
              >
                <Camera className="h-4 w-4" />
                <span className="mt-0.5 text-[10px]">Quét</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex h-16 w-12 shrink-0 flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-white text-slate-500 hover:border-blue-400 hover:text-blue-600"
                title="Nhập thêm ảnh hoặc PDF"
              >
                <Plus className="h-4 w-4" />
                <span className="mt-0.5 text-[10px]">Thêm</span>
              </button>
            </div>
          </div>

          <aside className="w-full border-t border-slate-200 bg-white lg:w-[400px] lg:border-l lg:border-t-0">
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 p-1.5">
              {[
                { id: 'edit', label: 'Chỉnh trang', icon: SlidersVertical },
                { id: 'ocr', label: 'Soát chữ', icon: FileText },
                { id: 'export', label: 'Xuất tệp', icon: Download },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = sideTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setSideTab(tab.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition sm:text-sm ${
                      active ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="max-h-[calc(100vh-130px)] overflow-y-auto p-4">
              {sideTab === 'edit' && (
                <div className="space-y-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Bộ màu</span>
                      <button onClick={applyFilterAllPages} className="text-xs font-medium text-blue-600 hover:underline">
                        Áp dụng cho tất cả trang
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {FILTERS.map((f) => (
                        <button
                          key={f.id}
                          onClick={() => updateActivePage({ filter: f.id })}
                          className={`rounded-xl border px-2.5 py-2 text-left transition ${
                            activePage.filter === f.id ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-semibold">{f.name}</div>
                          <div className="mt-0.5 truncate text-[10px] text-slate-500">{f.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Cường độ bộ lọc
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                      {[
                        { id: 'light', label: 'Nhẹ' },
                        { id: 'medium', label: 'Vừa · mặc định' },
                        { id: 'strong', label: 'Mạnh' },
                      ].map((it) => (
                        <button
                          key={it.id}
                          onClick={() => updateActivePage({ filterIntensity: it.id })}
                          className={`rounded-lg py-1.5 text-xs font-medium transition ${
                            activePage.filterIntensity === it.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {it.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center gap-2.5">
                      <BookOpen className="h-4 w-4 text-blue-600" />
                      <div>
                        <div className="text-sm font-medium text-slate-900">Làm phẳng trang sách</div>
                        <div className="text-xs text-slate-500">Cân bằng ánh sáng vùng gáy; không sửa hình học trang cong</div>
                      </div>
                    </div>
                    <button
                      onClick={() => updateActivePage({ flattenBook: !activePage.flattenBook })}
                      className={`h-6 w-11 rounded-full transition-colors ${activePage.flattenBook ? 'bg-blue-600' : 'bg-slate-300'}`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                          activePage.flattenBook ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-3">
                    <button
                      onClick={() => setAdjustExpanded((v) => !v)}
                      className="flex w-full items-center justify-between text-sm font-medium text-slate-900"
                    >
                      <span className="flex items-center gap-2">
                        <SlidersVertical className="h-4 w-4 text-slate-600" />
                        Tinh chỉnh ảnh (Tương phản · Độ sáng · Chi tiết)
                      </span>
                      {adjustExpanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </button>
                    {adjustExpanded && (
                      <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Tương phản</span>
                            <span className="font-mono">{adjustValues.contrast}</span>
                          </div>
                          <input
                            type="range"
                            min="-50"
                            max="50"
                            value={adjustValues.contrast}
                            onChange={(e) => setAdjustValues((v) => ({ ...v, contrast: Number(e.target.value) }))}
                            className="w-full accent-blue-600"
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Độ sáng</span>
                            <span className="font-mono">{adjustValues.brightness}</span>
                          </div>
                          <input
                            type="range"
                            min="-50"
                            max="50"
                            value={adjustValues.brightness}
                            onChange={(e) => setAdjustValues((v) => ({ ...v, brightness: Number(e.target.value) }))}
                            className="w-full accent-blue-600"
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Chi tiết / Độ nét</span>
                            <span className="font-mono">{adjustValues.detail}</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={adjustValues.detail}
                            onChange={(e) => setAdjustValues((v) => ({ ...v, detail: Number(e.target.value) }))}
                            className="w-full accent-blue-600"
                          />
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <button
                            onClick={() => {
                              const zero = { contrast: 0, brightness: 0, detail: 0 };
                              setAdjustValues(zero);
                              updateActivePage({ adjustments: zero });
                            }}
                            className="text-xs font-medium text-slate-500 hover:text-slate-800"
                          >
                            Đặt lại
                          </button>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setAdjustValues(activePage.adjustments || { contrast: 0, brightness: 0, detail: 0 });
                                setAdjustExpanded(false);
                              }}
                              className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                            >
                              Hủy
                            </button>
                            <button
                              onClick={() => updateActivePage({ adjustments: adjustValues })}
                              className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-500"
                            >
                              Áp dụng
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Khổ giấy của trang
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'auto', label: 'Tự nhận A4' },
                        { id: 'a4', label: 'A4 (210×297)' },
                        { id: 'original', label: 'Giữ tỷ lệ ảnh' },
                      ].map((it) => (
                        <button
                          key={it.id}
                          onClick={() => updateActivePage({ pageSize: it.id })}
                          className={`rounded-xl border py-2 text-xs font-medium transition ${
                            activePage.pageSize === it.id
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {it.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setCropOpen(true)}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
                    >
                      <Crop className="h-4 w-4 text-blue-600" />
                      Cắt 4 góc
                    </button>
                    <button
                      onClick={() => updateActivePage({ rotation: ((activePage.rotation || 0) + 90) % 360 })}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
                    >
                      <RotateCw className="h-4 w-4 text-blue-600" />
                      Xoay 90°
                    </button>
                    <button
                      onClick={() => setSignatureOpen(true)}
                      className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition ${
                        activePage.signature
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <PenTool className="h-4 w-4 text-blue-600" />
                      {activePage.signature ? 'Đã ký tên' : 'Ký tên'}
                    </button>
                    <button
                      onClick={() => setWatermarkOpen(true)}
                      className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition ${
                        activePage.watermark
                          ? 'border-rose-400 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <ShieldCheck className="h-4 w-4 text-rose-600" />
                      {activePage.watermark ? 'Đã đóng dấu mờ' : 'Dấu mờ'}
                    </button>
                    <button
                      onClick={() => setAnnotateTool('pen')}
                      className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition ${
                        activePage.annotationUrl
                          ? 'border-amber-500 bg-amber-50 text-amber-800'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <Highlighter className="h-4 w-4 text-amber-600" />
                      Vẽ · Tô sáng · Dấu
                    </button>
                    <button
                      onClick={() => setAnnotateTool('redact')}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
                    >
                      <EyeOff className="h-4 w-4 text-slate-700" />
                      Che thông tin
                    </button>
                    <button
                      onClick={() => setAnnotateTool('clean')}
                      className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 py-2.5 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
                    >
                      <Eraser className="h-4 w-4 text-emerald-600" />
                      Xóa ngón tay
                    </button>
                    <button
                      onClick={async () => {
                        setProcessingPage(true);
                        try {
                          const [p1Url, p2Url] = await splitBookSpreadDataUrl(
                            activePage.processedUrl || activePage.originalUrl,
                            0.5,
                            false
                          );
                          const mkPg = async (url) => {
                            const pg = {
                              ...activePage,
                              id: uid('pg'),
                              originalUrl: url,
                              processedUrl: url,
                              corners: [
                                { x: 0, y: 0 },
                                { x: 1, y: 0 },
                                { x: 1, y: 1 },
                                { x: 0, y: 1 },
                              ],
                              flattenBook: true,
                              pageSize: 'a4',
                              ocrText: '',
                              ocrLines: [],
                              prevOcrText: '',
                            };
                            const cv = await renderProcessedPage(pg, 1600);
                            pg.processedUrl = cv.toDataURL('image/jpeg', 0.92);
                            return pg;
                          };
                          const first = await mkPg(p1Url);
                          const second = await mkPg(p2Url);
                          setDocuments((prev) =>
                            prev.map((d) => {
                              if (d.id !== activeDoc.id) return d;
                              const nextPages = [...d.pages];
                              nextPages.splice(activePageIdx, 1, first, second);
                              return { ...d, pages: nextPages, updatedAt: Date.now() };
                            })
                          );
                          showToast('Đã tách đôi trang sách thành 2 trang A4 riêng biệt!');
                        } finally {
                          setProcessingPage(false);
                        }
                      }}
                      className="flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 py-2.5 text-sm font-medium text-amber-900 hover:bg-amber-100"
                    >
                      <BookOpen className="h-4 w-4 text-amber-600" />
                      Tách đôi sách
                    </button>
                  </div>

                  <div>
                    <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Sắp xếp trang
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        disabled={activePageIdx === 0}
                        onClick={() => moveActivePage(-1)}
                        className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Chuyển trước
                      </button>
                      <button
                        disabled={activePageIdx === activeDoc.pages.length - 1}
                        onClick={() => moveActivePage(1)}
                        className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      >
                        Chuyển sau
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={deleteCurrentPage}
                        className="flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-medium text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa trang
                      </button>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <button
                        onClick={() => replaceImgRef.current?.click()}
                        className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Thay ảnh
                      </button>
                      <button
                        onClick={duplicateActivePage}
                        className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Nhân bản
                      </button>
                      <button
                        onClick={() => handleExport('jpg')}
                        className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Xuất trang này
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {sideTab === 'ocr' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={ocrRunning}
                      onClick={() => runPageOcr('fast')}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4" />
                      Đọc chữ trang này
                    </button>
                    <button
                      disabled={ocrRunning}
                      onClick={() => runPageOcr('deep')}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                    >
                      <FileCheck className="h-4 w-4" />
                      Đọc kỹ trang này
                    </button>
                  </div>

                  {activeDoc.pages.length > 1 && (
                    <button
                      disabled={ocrRunning}
                      onClick={() => runAllPagesOcr('deep')}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Đọc kỹ toàn bộ ({activeDoc.pages.length} trang)
                    </button>
                  )}

                  {ocrRunning && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-blue-800">
                        <span className="truncate pr-2">{ocrStatusText}</span>
                        <span>{ocrProgress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200">
                        <div className="h-full bg-blue-600 transition-all" style={{ width: `${ocrProgress}%` }} />
                      </div>
                      <button
                        onClick={() => {
                          ocrCancelRef.current = true;
                          setOcrRunning(false);
                          showToast('Đã hủy quá trình đọc chữ.');
                        }}
                        className="mt-2 text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Hủy đọc chữ
                      </button>
                    </div>
                  )}

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Văn bản nhận dạng
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setShowOcrCompare((v) => !v)}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          {showOcrCompare ? 'Ẩn đối chiếu' : 'Đối chiếu ảnh'}
                        </button>
                        <button
                          onClick={toggleSpeak}
                          className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                            speaking
                              ? 'border-rose-300 bg-rose-50 text-rose-700'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                          title="Đọc to văn bản nhận dạng"
                        >
                          {speaking ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                          {speaking ? 'Dừng' : 'Đọc to'}
                        </button>
                        <select
                          value={speechRate}
                          onChange={(e) => setSpeechRate(Number(e.target.value))}
                          className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[11px] outline-none"
                          title="Tốc độ đọc to"
                        >
                          <option value={0.85}>0.85×</option>
                          <option value={1}>1×</option>
                          <option value={1.25}>1.25×</option>
                        </select>
                        <button
                          onClick={() =>
                            copyToClipboard(activePage.ocrText || '').then(() =>
                              showToast('Đã sao chép văn bản nhận dạng!')
                            )
                          }
                          className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Copy className="h-3 w-3" />
                          Chép
                        </button>
                      </div>
                    </div>

                    {showOcrCompare && (
                      <div className="mb-2 max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2">
                        <img
                          src={activePage.processedUrl || activePage.originalUrl}
                          alt="Đối chiếu ảnh"
                          className="w-full rounded object-contain"
                        />
                      </div>
                    )}

                    <textarea
                      rows={9}
                      value={activePage.ocrText || ''}
                      onChange={(e) => updateActivePage({ ocrText: e.target.value }, false)}
                      placeholder="Chạm vào đây để sửa văn bản hoặc nhấn 'Đọc chữ trang này' để trích xuất tự động..."
                      className="w-full rounded-xl border border-slate-300 p-3 text-sm leading-relaxed text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />

                    {activePage.prevOcrText && activePage.prevOcrText !== activePage.ocrText && (
                      <div className="mt-2 flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        <span>Có bản chữ trước lần đọc gần nhất</span>
                        <button
                          onClick={() =>
                            updateActivePage(
                              { ocrText: activePage.prevOcrText, prevOcrText: activePage.ocrText },
                              false
                            )
                          }
                          className="font-semibold underline"
                        >
                          Khôi phục bản cũ
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">Thứ tự đọc và xuất Word</label>
                      <select
                        value={readingOrder}
                        onChange={(e) => setReadingOrder(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      >
                        <option value="auto">Tự nhận bảng / hàng hoặc đoạn văn</option>
                        <option value="row">Theo hàng của bảng (dựng bảng Word)</option>
                        <option value="column">Theo cột văn bản (2 cột trái – phải)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">Bố cục nhận dạng (Tesseract PSM)</label>
                      <select
                        value={layoutMode}
                        onChange={(e) => setLayoutMode(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      >
                        <option value="auto">Tự nhận bố cục (PSM 3)</option>
                        <option value="block">Một khối văn bản đồng nhất (PSM 6)</option>
                        <option value="sparse">Chữ rời rạc trên ảnh / biểu mẫu (PSM 11)</option>
                      </select>
                    </div>
                    <div className="space-y-1.5 pt-1 text-xs text-slate-700">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={bilingualOcr}
                          onChange={(e) => setBilingualOcr(e.target.checked)}
                          className="rounded accent-blue-600"
                        />
                        Đọc kỹ Việt – Anh (tài liệu song ngữ)
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={ocrDeskew}
                          onChange={(e) => setOcrDeskew(e.target.checked)}
                          className="rounded accent-blue-600"
                        />
                        Căn thẳng chữ nghiêng nhẹ (±6° tự động)
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={ocrNormalizeLight}
                          onChange={(e) => setOcrNormalizeLight(e.target.checked)}
                          className="rounded accent-blue-600"
                        />
                        Cân bằng vùng sáng tối cục bộ
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={ocrDenoise}
                          onChange={(e) => setOcrDenoise(e.target.checked)}
                          className="rounded accent-blue-600"
                        />
                        Giảm nhiễu hạt giấy (lọc trung vị 3×3)
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {sideTab === 'export' && (
                <div className="space-y-4">
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Thiết lập PDF chuyên nghiệp
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        {(() => {
                          const kb = estimatePdfSizeKB(activeDoc.pages, exportQuality, exportCustomJpeg);
                          return kb > 1024 ? `~${(kb / 1024).toFixed(2)} MB` : `~${kb} KB`;
                        })()}
                      </span>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">Chất lượng & Nén ảnh PDF</label>
                      <select
                        value={exportQuality}
                        onChange={(e) => {
                          setExportQuality(e.target.value);
                          setExportCustomJpeg(null);
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm outline-none"
                      >
                        {PDF_QUALITIES.map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.label}
                          </option>
                        ))}
                      </select>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Mức nén JPEG tùy chỉnh</span>
                        <span className="font-mono font-semibold text-slate-700">
                          {Math.round(
                            (exportCustomJpeg ??
                              (PDF_QUALITIES.find((q) => q.id === exportQuality)?.jpegQuality || 0.82)) * 100
                          )}
                          %
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.4"
                        max="0.96"
                        step="0.02"
                        value={
                          exportCustomJpeg ??
                          (PDF_QUALITIES.find((q) => q.id === exportQuality)?.jpegQuality || 0.82)
                        }
                        onChange={(e) => setExportCustomJpeg(Number(e.target.value))}
                        className="w-full accent-blue-600"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">Khổ giấy</label>
                        <select
                          value={exportSizeMode}
                          onChange={(e) => setExportSizeMode(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none"
                        >
                          {PDF_PAGE_SIZES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">Hướng giấy</label>
                        <select
                          value={exportOrientation}
                          onChange={(e) => setExportOrientation(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none"
                        >
                          <option value="auto">Tự động theo trang</option>
                          <option value="portrait">Dọc (Portrait)</option>
                          <option value="landscape">Ngang (Landscape)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">Căn lề trang</label>
                        <select
                          value={exportMarginPreset}
                          onChange={(e) => setExportMarginPreset(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none"
                        >
                          {PDF_MARGINS.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">Cách căn ảnh</label>
                        <select
                          value={exportFitMode}
                          onChange={(e) => setExportFitMode(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none"
                        >
                          <option value="contain">Vừa khung (không cắt mép)</option>
                          <option value="cover">Lấp đầy khung</option>
                        </select>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 pt-0.5 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={exportPageNumbers}
                        onChange={(e) => setExportPageNumbers(e.target.checked)}
                        className="rounded accent-blue-600"
                      />
                      <Hash className="h-3.5 w-3.5 text-slate-500" />
                      Đánh số trang tự động khi xuất PDF
                    </label>

                    {exportPageNumbers && (
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={exportPageNumPos}
                          onChange={(e) => setExportPageNumPos(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none"
                        >
                          <option value="bottom_right">Góc phải dưới</option>
                          <option value="bottom_center">Giữa dưới</option>
                          <option value="top_right">Góc phải trên</option>
                        </select>
                        <select
                          value={exportPageNumFmt}
                          onChange={(e) => setExportPageNumFmt(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none"
                        >
                          <option value="Trang {n} / {t}">Trang 1 / N</option>
                          <option value="{n} / {t}">1 / N</option>
                          <option value="- {n} -">- 1 -</option>
                        </select>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={exportHeader}
                        onChange={(e) => setExportHeader(e.target.value)}
                        placeholder="Đầu trang (VD: Tên đơn vị...)"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                      />
                      <input
                        type="text"
                        value={exportFooter}
                        onChange={(e) => setExportFooter(e.target.value)}
                        placeholder="Chân trang (VD: Nội bộ...)"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5">
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                        <Lock className="h-3.5 w-3.5 text-amber-600" />
                        Mật khẩu PDF (RC4 128-bit cũ — không dùng cho dữ liệu nhạy cảm)
                      </label>
                      <div className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2 py-1">
                        <input
                          type={showExportPass ? 'text' : 'password'}
                          value={exportPassword}
                          onChange={(e) => setExportPassword(e.target.value)}
                          placeholder="Để trống nếu không đặt mật khẩu..."
                          className="flex-1 bg-transparent text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowExportPass((v) => !v)}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          {showExportPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={() => setPdfPreviewOpen(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Printer className="h-4 w-4 text-blue-300" />
                      Xem trước trang & In PDF trực tiếp
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Định dạng tệp
                    </span>

                    <button
                      onClick={() => handleExport('searchable_pdf')}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-left transition hover:border-blue-400 hover:bg-blue-50/40"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-xs font-bold text-rose-700">
                        PDF
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-slate-900">PDF có thể tìm kiếm (Tiếng Việt)</div>
                        <div className="text-xs text-slate-500">
                          Giữ bố cục ảnh quét, nhúng lớp chữ Unicode tiếng Việt có dấu để Ctrl+F & sao chép
                        </div>
                      </div>
                      <Download className="h-4 w-4 text-slate-400" />
                    </button>

                    <div className="rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-400 hover:bg-blue-50/40">
                      <button
                        disabled={exportingWord}
                        onClick={() => handleExport('word')}
                        className="flex w-full items-center gap-3 text-left disabled:opacity-60"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-blue-700">
                          W
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-slate-900">
                            {exportingWord ? 'Đang tự động đọc chữ & tạo Word...' : 'Word có thể chỉnh sửa (.docx)'}
                          </div>
                          <div className="text-xs text-slate-500">
                            Dựng lại bảng biểu và đoạn văn từ kết quả OCR; kiểm tra bố cục sau xuất
                          </div>
                        </div>
                        <Download className="h-4 w-4 text-slate-400" />
                      </button>
                      <label className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={deepWordOcr}
                          onChange={(e) => setDeepWordOcr(e.target.checked)}
                          className="rounded accent-blue-600"
                        />
                        Tự động đọc kỹ tiếng Việt các trang chưa nhận dạng khi xuất Word
                      </label>
                    </div>

                    <button
                      onClick={() => handleExport('image_pdf')}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-left transition hover:border-blue-400 hover:bg-blue-50/40"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-xs font-bold text-amber-800">
                        IMG
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-slate-900">PDF ảnh</div>
                        <div className="text-xs text-slate-500">Lưu ảnh đã chỉnh màu, xuất nhanh không nhúng lớp chữ</div>
                      </div>
                      <Download className="h-4 w-4 text-slate-400" />
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleExport('jpg')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40"
                      >
                        <ImageIcon className="h-4 w-4 text-emerald-600" />
                        Lưu ảnh JPG
                      </button>
                      <button
                        onClick={() => handleExport('txt')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40"
                      >
                        <FileText className="h-4 w-4 text-indigo-600" />
                        Xuất chữ (.txt)
                      </button>
                    </div>

                    <button
                      onClick={() => handleExport('long_jpg')}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <Layers className="h-4 w-4 text-emerald-600" />
                      Xuất Ảnh dài liền mạch ({activeDoc.pages.length} trang nối dọc .jpg)
                    </button>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Printer className="h-3.5 w-3.5 text-blue-600" />
                        In ghép nhiều trang trên 1 tờ A4
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handlePrintNUp(2)}
                          className="rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400"
                        >
                          2 trang / 1 tờ
                        </button>
                        <button
                          onClick={() => handlePrintNUp(4)}
                          className="rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400"
                        >
                          4 trang / 1 tờ
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>

        {annotateTool && (
          <AnnotateModal
            page={activePage}
            initialTool={annotateTool}
            onCancel={() => setAnnotateTool(null)}
            onApply={(dataUrl) => {
              setAnnotateTool(null);
              updateActivePage({ annotationUrl: dataUrl, ocrText: '', ocrLines: [], prevOcrText: '', sampleOcr: '' });
              showToast(dataUrl ? 'Đã lưu lớp chú thích & che mờ lên trang!' : 'Đã xóa lớp chú thích.');
            }}
          />
        )}

        {presentationOpen && (
          <PresentationModal
            doc={activeDoc}
            initialPageIdx={activePageIdx}
            onClose={() => setPresentationOpen(false)}
          />
        )}

        {signatureOpen && (
          <SignatureModal
            currentSignature={activePage.signature}
            savedSignatures={savedSignatures}
            onSaveSignature={(sig) =>
              setSavedSignatures((prev) => (prev.includes(sig) ? prev : [sig, ...prev].slice(0, 12)))
            }
            onDeleteSavedSignature={(idx) => setSavedSignatures((prev) => prev.filter((_, i) => i !== idx))}
            onCancel={() => setSignatureOpen(false)}
            onRemove={() => {
              setSignatureOpen(false);
              updateActivePage({ signature: null });
              showToast('Đã gỡ chữ ký khỏi trang.');
            }}
            onApply={(sigObj) => {
              setSignatureOpen(false);
              updateActivePage({ signature: sigObj });
              showToast('Đã chèn chữ ký điện tử lên trang!');
            }}
          />
        )}

        {watermarkOpen && (
          <WatermarkModal
            currentWatermark={activePage.watermark}
            onCancel={() => setWatermarkOpen(false)}
            onRemove={() => {
              setWatermarkOpen(false);
              updateActivePage({ watermark: null });
              showToast('Đã gỡ dấu mờ bảo mật.');
            }}
            onApplyPage={(wm) => {
              setWatermarkOpen(false);
              updateActivePage({ watermark: wm });
              showToast('Đã đóng dấu mờ lên trang hiện tại.');
            }}
            onApplyAll={async (wm) => {
              setWatermarkOpen(false);
              setProcessingPage(true);
              try {
                const next = [];
                for (const pg of activeDoc.pages) {
                  const updated = { ...pg, watermark: wm };
                  const cv = await renderProcessedPage(updated, 1600);
                  next.push({ ...updated, processedUrl: cv.toDataURL('image/jpeg', 0.9) });
                }
                setDocuments((prev) =>
                  prev.map((d) => (d.id === activeDoc.id ? { ...d, pages: next, updatedAt: Date.now() } : d))
                );
                showToast(`Đã đóng dấu mờ cho tất cả ${next.length} trang.`);
              } finally {
                setProcessingPage(false);
              }
            }}
          />
        )}

        {cropOpen && (
          <CropModal
            page={activePage}
            onCancel={() => setCropOpen(false)}
            onApply={(corners, docType) => {
              setCropOpen(false);
              const patch = { corners, cropDetected: true, docType: docType || 'page' };
              if (docType === 'whiteboard') patch.filter = 'whiteboard';
              else if (docType === 'photo') patch.filter = 'photo';
              else if (docType === 'page') patch.pageSize = 'a4';
              updateActivePage(patch);
              showToast('Đã cắt góc và căn phẳng trang theo loại tài liệu!');
            }}
          />
        )}

        {zoomOpen && (
          <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 p-4">
            <div className="mb-3 flex items-center justify-between text-white">
              <span className="text-sm font-semibold">
                Trang quét phóng to ({activePageIdx + 1}/{activeDoc.pages.length})
              </span>
              <button
                onClick={() => setZoomOpen(false)}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium hover:bg-slate-700"
              >
                Đóng
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto">
              <img src={displayImgUrl} alt="Phóng to" className="max-h-full max-w-full rounded shadow-2xl" />
            </div>
          </div>
        )}

        {cameraOpen && (
          <CameraModal
            initialMode={cameraInitialMode}
            onClose={() => setCameraOpen(false)}
            onCaptureComplete={(pages, customTitle) => {
              setCameraOpen(false);
              addOrAppendPages(pages, customTitle || 'Bản quét');
            }}
            onImportFiles={() => fileInputRef.current?.click()}
          />
        )}

        {pdfPreviewOpen && (
          <PdfPreviewModal
            doc={activeDoc}
            qualityId={exportQuality}
            customJpegQuality={exportCustomJpeg}
            pdfSizeMode={exportSizeMode}
            orientation={exportOrientation}
            marginPreset={exportMarginPreset}
            fitMode={exportFitMode}
            includePageNumbers={exportPageNumbers}
            pageNumberPos={exportPageNumPos}
            pageNumberFormat={exportPageNumFmt}
            headerText={exportHeader}
            footerText={exportFooter}
            password={exportPassword}
            onChangeOptions={(patch) => {
              if (patch.pdfSizeMode !== undefined) setExportSizeMode(patch.pdfSizeMode);
              if (patch.orientation !== undefined) setExportOrientation(patch.orientation);
              if (patch.marginPreset !== undefined) setExportMarginPreset(patch.marginPreset);
              if (patch.qualityId !== undefined) setExportQuality(patch.qualityId);
              if (patch.customJpegQuality !== undefined) setExportCustomJpeg(patch.customJpegQuality);
              if (patch.password !== undefined) setExportPassword(patch.password);
            }}
            onClose={() => setPdfPreviewOpen(false)}
            onDownloadReady={(res) => {
              setPdfPreviewOpen(false);
              setExportResult(res);
            }}
            showToast={showToast}
          />
        )}

        {wirelessOpen && (
          <WirelessShareModal
            doc={activeDoc}
            initialReceiveCode={initialReceiveCode}
            onReceiveDocument={(newDoc) => {
              setDocuments((prev) => [newDoc, ...prev]);
              setActiveDocId(newDoc.id);
              setActivePageIdx(0);
            }}
            onClose={() => {
              setWirelessOpen(false);
              setInitialReceiveCode('');
            }}
            showToast={showToast}
          />
        )}

        {pdfImportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
              <h3 className="text-base font-bold text-slate-900">Nhập tệp PDF thực tế</h3>
              <p className="mt-1 text-xs text-slate-500">Tệp đã chọn: {pdfImportModal.fileName}</p>
              <div className="mt-4 space-y-2">
                {[
                  { id: 'auto_optimize', label: 'Tự động dò mép & tối ưu trang scan' },
                  { id: 'keep_original', label: 'Giữ nguyên ảnh gốc & lớp chữ của PDF' },
                  { id: 'custom', label: 'Tùy chỉnh cắt góc từng trang sau khi nhập' },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-sm ${
                      pdfImportMode === opt.id
                        ? 'border-blue-500 bg-blue-50/70 font-medium text-blue-900'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="pdfImportOptionEditor"
                      checked={pdfImportMode === opt.id}
                      onChange={() => setPdfImportMode(opt.id)}
                      className="accent-blue-600"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
              {pdfImporting && (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-blue-50 p-3 text-xs font-medium text-blue-800">
                  <RefreshCw className="h-4 w-4 shrink-0 animate-spin" />
                  <span>{pdfImportProgress}</span>
                </div>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  disabled={pdfImporting}
                  onClick={() => setPdfImportModal(null)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                >
                  Hủy
                </button>
                <button
                  disabled={pdfImporting}
                  onClick={handleConfirmPdfImport}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {pdfImporting ? 'Đang nhập...' : 'Nhập PDF'}
                </button>
              </div>
            </div>
          </div>
        )}

        {exportResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <Check className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Hồ sơ đã sẵn sàng</h3>
              <p className="mt-1 text-sm text-slate-600">
                {exportResult.filename} · {exportResult.pageCount} trang ({exportResult.format})
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  onClick={() => {
                    downloadBlob(exportResult.blob, exportResult.filename);
                    showToast(`Đang tải xuống ${exportResult.filename}`);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
                >
                  <Download className="h-4 w-4" />
                  Tải về máy
                </button>
                <button
                  onClick={async () => {
                    try {
                      if (navigator.share) {
                        const file = new File([exportResult.blob], exportResult.filename, {
                          type: exportResult.blob.type,
                        });
                        await navigator.share({ title: exportResult.filename, files: [file] });
                      } else {
                        setExportResult(null);
                        setWirelessOpen(true);
                      }
                    } catch {
                      setExportResult(null);
                      setWirelessOpen(true);
                    }
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Share2 className="h-4 w-4" />
                  Chia sẻ
                </button>
                <button
                  onClick={() => setExportResult(null)}
                  className="py-2 text-sm font-medium text-slate-500 hover:text-slate-800"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl sm:text-sm">
            {toast}
          </div>
        )}
      </div>
    );
  }

  // ================= DASHBOARD / HOME VIEW =================
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <input ref={backupInputRef} type="file" accept=".json" className="hidden" onChange={async e=>{
        const f=e.target.files?.[0];e.target.value='';if(!f)return;
        try{
          const backup=JSON.parse(await f.text());
          if(backup.format!=='QVB_FULL_BACKUP_V4'||!Array.isArray(backup.documents)||!backup.documents.every(d=>typeof d.title==='string'&&Array.isArray(d.pages)&&d.pages.every(p=>typeof p.originalUrl==='string'&&p.originalUrl.startsWith('data:image/'))))throw new Error('Bản sao lưu không hợp lệ');
          const imported=backup.documents.map(d=>({...d,id:uid('doc'),folderId:'work',pages:d.pages.map(p=>({...p,id:uid('pg')}))}));
          setDocuments(prev=>[...imported,...prev]);showToast('Đã nhập thêm '+imported.length+' hồ sơ, không ghi đè dữ liệu hiện có.');
        }catch(err){showToast(err?.message||'Không đọc được bản sao lưu');}
      }}/>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,.heic,.heif,.tif,.tiff,.pdf,application/pdf"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = '';
          if (files.length) {
            setPdfImportModal({
              files,
              fileName: files.length === 1 ? files[0].name : `${files.length} tệp PDF`,
            });
          }
        }}
        className="hidden"
      />

      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4">
          <div
            style={{ backgroundColor: accent.primary }}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
          >
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-slate-900">{appConfig.brandName}</div>
            <div className="text-[11px] text-slate-500">{appConfig.version}</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {[
            { id: 'home', label: 'Trang chủ', icon: House },
            { id: 'docs', label: 'Tất cả tài liệu', icon: FolderOpen },
            { id: 'tools', label: 'Công cụ', icon: Wrench },
            { id: 'me', label: 'Tôi', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = navTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setNavTab(item.id)}
                style={active ? { backgroundColor: accent.soft, color: accent.primary } : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active ? 'font-semibold' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <button
            onClick={() => setCameraOpen(true)}
            style={{ backgroundColor: accent.primary }}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90"
          >
            <Camera className="h-4 w-4" />
            Quét ngay
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col pb-20 md:pb-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2 md:hidden">
            <div
              style={{ backgroundColor: accent.primary }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
            >
              <FileText className="h-4 w-4" />
            </div>
            <span className="text-base font-bold text-slate-900">{appConfig.brandName}</span>
          </div>

          <h1 className="hidden text-lg font-bold text-slate-900 md:block">
            {navTab === 'home' && 'Trang chủ'}
            {navTab === 'docs' && 'Tất cả tài liệu'}
            {navTab === 'tools' && 'Bộ công cụ xử lý'}
            {navTab === 'me' && 'Không gian của tôi'}
          </h1>

          <div className="flex items-center gap-2">
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên hoặc nội dung OCR..."
                className="w-56 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
            <button
              onClick={() => setWirelessOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
            >
              <Wifi className="h-4 w-4 text-blue-600" />
              <span className="hidden sm:inline">Chia sẻ không dây</span>
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
              title="Cài đặt quét & hệ thống"
            >
              <Settings className="h-4 w-4 text-slate-600" />
              <span className="hidden sm:inline">Cài đặt</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6">
          {navTab === 'home' && (
            <div className="space-y-6">
              <div
                style={{ background: `linear-gradient(135deg, ${accent.primary} 0%, #1e40af 100%)` }}
                className="flex flex-col justify-between gap-4 rounded-2xl p-5 text-white shadow-md sm:flex-row sm:items-center sm:p-6"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium">
                    <Sparkles className="h-3.5 w-3.5" />
                    Xử lý trực tiếp trên trình duyệt · Lưu trữ IndexedDB tại máy
                  </div>
                  <h2 className="mt-2 text-xl font-bold sm:text-2xl">
                    Quét văn bản, nhận dạng chữ & xuất PDF tiếng Việt
                  </h2>
                  <p className="mt-1 text-sm text-blue-100">
                    Chụp từ camera, dán ảnh (Ctrl+V) hoặc nhập tệp PDF/Ảnh có sẵn để cắt 4 góc, OCR và xuất PDF/Word.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    onClick={() => setCameraOpen(true)}
                    className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-700 shadow hover:bg-blue-50"
                  >
                    <Camera className="h-4 w-4" />
                    Quét ngay
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/25"
                  >
                    <Upload className="h-4 w-4" />
                    Nhập ảnh / PDF
                  </button>
                </div>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer?.files?.length) handleIncomingFiles(e.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-between gap-3 rounded-2xl border-2 border-dashed p-4 transition sm:flex-row sm:px-5 ${
                  dragActive ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-white hover:border-blue-400'
                }`}
              >
                <div className="flex items-center gap-3 text-center sm:text-left">
                  <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:flex">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Kéo thả ảnh hoặc tệp PDF vào đây (giấy tờ, CCCD, hóa đơn, bảng trắng)
                    </div>
                    <div className="text-xs text-slate-500">
                      Hỗ trợ thật JPG, PNG, WEBP, HEIC, TIFF nhiều trang, AVIF và PDF · Tự động cắt mép và trích chữ.
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Chọn tệp
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrivacy(true)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Quyền riêng tư
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                {[
                  { label: 'Quét hàng loạt', icon: Layers, color: 'bg-blue-50 text-blue-600', action: () => { setCameraInitialMode('batch'); setCameraOpen(true); } },
                  { label: 'Chụp Sách 2 trang', icon: BookOpen, color: 'bg-amber-50 text-amber-600', action: () => { setCameraInitialMode('book'); setCameraOpen(true); } },
                  { label: 'Chụp CCCD 2 mặt', icon: CreditCard, color: 'bg-teal-50 text-teal-600', action: () => { setCameraInitialMode('id_card'); setCameraOpen(true); } },
                  { label: 'Quét Bảng trắng', icon: Presentation, color: 'bg-indigo-50 text-indigo-600', action: () => { setCameraInitialMode('whiteboard'); setCameraOpen(true); } },
                  { label: 'Ghép PDF', icon: Layers, color: 'bg-sky-50 text-sky-600', action: () => setPdfToolsOpen('merge') },
                  { label: 'Tách PDF', icon: Scissors, color: 'bg-purple-50 text-purple-600', action: () => setPdfToolsOpen('split') },
                  { label: 'Ảnh sang PDF', icon: ImageIcon, color: 'bg-emerald-50 text-emerald-600', action: () => setPdfToolsOpen('img2pdf') },
                  { label: 'Cắt ghép PDF', icon: FilePlus, color: 'bg-rose-50 text-rose-600', action: () => setPdfToolsOpen('organize') },
                  { label: 'Nhập tệp PDF', icon: Upload, color: 'bg-cyan-50 text-cyan-600', action: () => pdfInputRef.current?.click() },
                  { label: 'Dán ảnh (Ctrl+V)', icon: Clipboard, color: 'bg-orange-50 text-orange-600', action: handlePasteButton },
                  { label: 'Ghép CCCD từ ảnh', icon: CreditCard, color: 'bg-emerald-50 text-emerald-700', action: () => setIdCardOpen(true) },
                  { label: 'Tạo thư mục', icon: FolderPlus, color: 'bg-slate-100 text-slate-700', action: () => setNewFolderModal(true) },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      onClick={item.action}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-blue-300 hover:shadow-sm"
                    >
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">Gần đây</h3>
                  <button onClick={() => setNavTab('docs')} className="text-sm font-medium text-blue-600 hover:underline">
                    Xem tất cả
                  </button>
                </div>

                {filteredDocs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <FileText className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                    <div className="text-base font-semibold text-slate-800">Chưa có bản quét</div>
                    <p className="mt-1 text-sm text-slate-500">Chụp trang đầu tiên hoặc nhập ảnh/PDF có sẵn để bắt đầu.</p>
                    <button
                      onClick={() => setCameraOpen(true)}
                      className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                    >
                      Quét tài liệu
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredDocs.map((doc) => (
                      <div
                        key={doc.id}
                        onClick={() => {
                          setActiveDocId(doc.id);
                          setActivePageIdx(0);
                          setSideTab('edit');
                        }}
                        className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-blue-400 hover:shadow-md"
                      >
                        <div className="relative flex h-44 items-center justify-center overflow-hidden bg-slate-100 p-3">
                          <img
                            src={doc.pages[0]?.processedUrl || doc.pages[0]?.originalUrl}
                            alt={doc.title}
                            className="max-h-full max-w-full rounded object-contain shadow-sm transition-transform group-hover:scale-[1.03]"
                          />
                          <span className="absolute bottom-2 right-2 rounded-lg bg-slate-900/75 px-2 py-0.5 text-xs font-semibold text-white">
                            {doc.pages.length} trang
                          </span>
                        </div>
                        <div className="p-3.5">
                          <div className="truncate text-sm font-semibold text-slate-900">{doc.title}</div>
                          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                            <span>{formatDateTime(doc.updatedAt)}</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">
                              {folders.find((f) => f.id === doc.folderId)?.name || 'Chung'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {navTab === 'docs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {folders.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setActiveFolder(f.id)}
                      className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        activeFolder === f.id
                          ? 'bg-blue-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Folder className="h-3.5 w-3.5" />
                      {f.name}
                    </button>
                  ))}
                  <button
                    onClick={() => setNewFolderModal(true)}
                    className="flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thư mục mới
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectDocsMode((v) => !v);
                      setSelectedDocIds([]);
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      selectDocsMode ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {selectDocsMode ? 'Hủy chọn' : 'Chọn tài liệu'}
                  </button>
                  {selectDocsMode && selectedDocIds.length > 0 && (
                    <button
                      onClick={handleDeleteSelectedDocs}
                      className="flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa ({selectedDocIds.length})
                    </button>
                  )}
                </div>
              </div>

              {filteredDocs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  Không có tài liệu nào trong thư mục này.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredDocs.map((doc) => {
                    const checked = selectedDocIds.includes(doc.id);
                    return (
                      <div
                        key={doc.id}
                        onClick={() => {
                          if (selectDocsMode) {
                            setSelectedDocIds((prev) =>
                              prev.includes(doc.id) ? prev.filter((id) => id !== doc.id) : [...prev, doc.id]
                            );
                          } else {
                            setActiveDocId(doc.id);
                            setActivePageIdx(0);
                          }
                        }}
                        className={`flex cursor-pointer items-center gap-4 rounded-2xl border bg-white p-3 transition ${
                          checked ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {selectDocsMode && (
                          <div>
                            {checked ? (
                              <SquareCheckBig className="h-5 w-5 text-blue-600" />
                            ) : (
                              <Square className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                        )}
                        <img
                          src={doc.pages[0]?.processedUrl || doc.pages[0]?.originalUrl}
                          alt={doc.title}
                          className="h-16 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-900">{doc.title}</div>
                          <div className="mt-1 text-xs text-slate-500">
                            {doc.pages.length} trang · Cập nhật {formatDateTime(doc.updatedAt)}
                          </div>
                        </div>
                        {!selectDocsMode && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveDocId(doc.id);
                                setActivePageIdx(0);
                                setSideTab('ocr');
                              }}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Trích chữ
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveDocId(doc.id);
                                setActivePageIdx(0);
                                setSideTab('export');
                              }}
                              className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                            >
                              Xuất tệp
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {navTab === 'tools' && (
            <div className="space-y-6">
              {[
                {
                  group: 'Quét tài liệu Pro',
                  items: [
                    {
                      title: 'Quét tài liệu',
                      desc: 'Chụp tài liệu bằng camera, dò mép giấy, thước cân bằng & tự động căn thẳng A4',
                      icon: Camera,
                      color: 'bg-blue-50 text-blue-600',
                      onClick: () => { setCameraInitialMode('single'); setCameraOpen(true); },
                    },
                    {
                      title: 'Quét hàng loạt (Batch)',
                      desc: 'Chụp liên tục nhiều trang kèm cuộn phim xem lại, xoay & xóa nhanh trong camera',
                      icon: Layers,
                      color: 'bg-indigo-50 text-indigo-600',
                      onClick: () => { setCameraInitialMode('batch'); setCameraOpen(true); },
                    },
                    {
                      title: 'Quét Sách (2 trang)',
                      desc: '1 lần bấm tự tách đôi trang sách theo đường gáy & làm phẳng bóng gáy sách',
                      icon: BookOpen,
                      color: 'bg-amber-50 text-amber-600',
                      onClick: () => { setCameraInitialMode('book'); setCameraOpen(true); },
                    },
                    {
                      title: 'Chụp CCCD / Thẻ 2 mặt',
                      desc: 'Quy trình chụp 2 bước có khung chuẩn thẻ ISO, tự ghép A4 & đóng dấu mờ bảo vệ',
                      icon: CreditCard,
                      color: 'bg-teal-50 text-teal-600',
                      onClick: () => { setCameraInitialMode('id_card'); setCameraOpen(true); },
                    },
                    {
                      title: 'Quét Bảng trắng / Slide',
                      desc: 'Khử nền phản sáng của bảng, làm nổi nét bút dạ màu xanh/đỏ/đen sắc nét',
                      icon: Presentation,
                      color: 'bg-violet-50 text-violet-600',
                      onClick: () => { setCameraInitialMode('whiteboard'); setCameraOpen(true); },
                    },
                    {
                      title: 'Trích xuất văn bản (OCR)',
                      desc: 'Nhận dạng chữ tiếng Việt và song ngữ Việt – Anh trực tiếp từ ảnh hoặc PDF',
                      icon: FileText,
                      color: 'bg-emerald-50 text-emerald-600',
                      onClick: () => {
                        if (documents[0]) {
                          setActiveDocId(documents[0].id);
                          setActivePageIdx(0);
                          setSideTab('ocr');
                        } else {
                          fileInputRef.current?.click();
                        }
                      },
                    },
                  ],
                },
                {
                  group: 'Nhập',
                  items: [
                    {
                      title: 'Dán ảnh',
                      desc: 'Dán nhanh ảnh chụp màn hình hoặc ảnh từ khay nhớ tạm (Ctrl+V)',
                      icon: Clipboard,
                      color: 'bg-amber-50 text-amber-600',
                      onClick: handlePasteButton,
                    },
                    {
                      title: 'Nhập ảnh (JPG, PNG, TIFF, HEIC)',
                      desc: 'Chọn một hoặc nhiều ảnh từ thiết bị để tự động cắt mép & tối ưu hóa',
                      icon: ImageIcon,
                      color: 'bg-violet-50 text-violet-600',
                      onClick: () => fileInputRef.current?.click(),
                    },
                    {
                      title: 'Nhập tập tin PDF thực tế',
                      desc: 'Đọc tất cả trang của tệp PDF có sẵn kèm trích xuất lớp chữ gốc',
                      icon: Upload,
                      color: 'bg-cyan-50 text-cyan-600',
                      onClick: () => pdfInputRef.current?.click(),
                    },
                  ],
                },
                {
                  group: 'Chuyển đổi',
                  items: [
                    {
                      title: 'Công cụ PDF (Ghép & Tách)',
                      desc: 'Nạp trực tiếp tệp PDF từ máy hoặc ghép/tách các hồ sơ đã quét',
                      icon: Layers,
                      color: 'bg-indigo-50 text-indigo-600',
                      onClick: () => setPdfToolsOpen('merge'),
                    },
                    {
                      title: 'Thành Word (.docx)',
                      desc: 'Chuyển nội dung tài liệu quét sang định dạng Word giữ bảng biểu',
                      icon: FileType,
                      color: 'bg-blue-50 text-blue-700',
                      onClick: () => {
                        if (documents[0]) {
                          setActiveDocId(documents[0].id);
                          setActivePageIdx(0);
                          setSideTab('export');
                        } else {
                          showToast('Hãy tạo hoặc mở một tài liệu trước khi chuyển sang Word.');
                        }
                      },
                    },
                    {
                      title: 'Cắt ghép PDF',
                      desc: 'Sắp xếp thứ tự, xoay 90° hoặc xóa từng trang trong hồ sơ PDF',
                      icon: Scissors,
                      color: 'bg-rose-50 text-rose-600',
                      onClick: () => setPdfToolsOpen('organize'),
                    },
                  ],
                },
              ].map((section) => (
                <div key={section.group}>
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{section.group}</h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {section.items.map((it) => {
                      const Icon = it.icon;
                      return (
                        <button
                          key={it.title}
                          onClick={it.onClick}
                          className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-400 hover:shadow-sm"
                        >
                          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${it.color}`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{it.title}</div>
                            <div className="mt-1 text-xs leading-relaxed text-slate-500">{it.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {navTab === 'me' && (
            <div className="mx-auto max-w-2xl space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <HardDrive className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Trên thiết bị này (IndexedDB)</h3>
                    <p className="text-xs text-slate-500">
                      Toàn bộ tài liệu được lưu cục bộ dung lượng lớn trong IndexedDB trình duyệt, không tải lên máy chủ ngoài.
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3.5 text-center">
                  <div>
                    <div className="text-lg font-bold text-slate-900">{documents.length}</div>
                    <div className="text-xs text-slate-500">Tài liệu</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      {documents.reduce((s, d) => s + d.pages.length, 0)}
                    </div>
                    <div className="text-xs text-slate-500">Trang quét</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      {estimatedKB > 1024 ? `${(estimatedKB / 1024).toFixed(1)} MB` : `${estimatedKB} KB`}
                    </div>
                    <div className="text-xs text-slate-500">Dung lượng</div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2">
                  <Palette className="h-5 w-5 text-blue-600" />
                  <h3 className="text-base font-bold text-slate-900">Tùy biến trang web của bạn</h3>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên thương hiệu / Tiêu đề ứng dụng
                  </label>
                  <input
                    type="text"
                    value={appConfig.brandName}
                    onChange={(e) => setAppConfig((prev) => ({ ...prev, brandName: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600">Màu chủ đạo giao diện</label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {ACCENTS.map((ac) => (
                      <button
                        key={ac.id}
                        onClick={() => setAppConfig((prev) => ({ ...prev, accentId: ac.id }))}
                        className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-medium ${
                          appConfig.accentId === ac.id
                            ? 'border-slate-900 bg-slate-50 font-semibold'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: ac.primary }} />
                        <span className="truncate">{ac.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
      <div className="flex flex-wrap gap-2 rounded-xl bg-slate-50 p-2 border border-slate-200 text-sm">
        <button title="Tải bản sao lưu toàn bộ tài liệu và ảnh gốc" onClick={()=>downloadBlob(new Blob([JSON.stringify({format:'QVB_FULL_BACKUP_V4',documents,folders,appConfig,savedSignatures,createdAt:new Date().toISOString()})],{type:'application/json'}),'QVB_Backup_'+new Date().toISOString().slice(0,10)+'.json')} className="rounded-md px-2 py-1 text-blue-700 hover:bg-blue-50">Sao lưu toàn bộ</button>
        <button title="Nhập tài liệu từ bản sao lưu, giữ nguyên tài liệu hiện tại" onClick={()=>backupInputRef.current?.click()} className="rounded-md px-2 py-1 text-blue-700 hover:bg-blue-50">Nhập bản sao lưu</button>
      </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Chất lượng xuất PDF mặc định</label>
                  <select
                    value={appConfig.defaultQuality}
                    onChange={(e) => {
                      setAppConfig((prev) => ({ ...prev, defaultQuality: e.target.value }));
                      setExportQuality(e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none"
                  >
                    {PDF_QUALITIES.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {appConfig.brandName} · {appConfig.version}
                    </div>
                    <div className="text-xs text-slate-500">
                      Xây dựng bằng React + Tailwind CSS + PWA · Sẵn sàng triển khai lên Cloudflare Pages / GitHub Pages.
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const s = generateSampleDocument(1);
                      addOrAppendPages(
                        [
                          {
                            id: uid('pg'),
                            originalUrl: s.dataUrl,
                            processedUrl: s.dataUrl,
                            filter: 'original',
                            filterIntensity: 'medium',
                            flattenBook: false,
                            rotation: 0,
                            pageSize: 'a4',
                            adjustments: { contrast: 0, brightness: 0, detail: 0 },
                            corners: [
                              { x: 0, y: 0 },
                              { x: 1, y: 0 },
                              { x: 1, y: 1 },
                              { x: 0, y: 1 },
                            ],
                            ocrText: s.sampleOcr,
                            ocrLines: [],
                            prevOcrText: '',
                            sampleOcr: s.sampleOcr,
                          },
                        ],
                        'Tài liệu mẫu',
                        { forceNewDoc: true }
                      );
                    }}
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    + Tạo thêm tài liệu mẫu
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white py-1.5 md:hidden">
        {[
          { id: 'home', label: 'Trang chủ', icon: House },
          { id: 'docs', label: 'Tài liệu', icon: FolderOpen },
          { id: 'tools', label: 'Công cụ', icon: Wrench },
          { id: 'me', label: 'Tôi', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = navTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setNavTab(item.id)}
              style={active ? { color: accent.primary } : undefined}
              className={`flex flex-col items-center justify-center py-1 text-[11px] font-medium ${
                active ? 'font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="mb-0.5 h-5 w-5" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {cameraOpen && (
        <CameraModal
          initialMode={cameraInitialMode}
          onClose={() => setCameraOpen(false)}
          onCaptureComplete={(pages, customTitle) => {
            setCameraOpen(false);
            addOrAppendPages(pages, customTitle || 'Bản quét', { forceNewDoc: true });
          }}
          onImportFiles={() => fileInputRef.current?.click()}
        />
      )}

      {pdfToolsOpen && (
        <PdfToolsModal
          initialTool={pdfToolsOpen}
          documents={documents}
          onAddDocument={(newDoc) => setDocuments((prev) => [newDoc, ...prev])}
          onClose={() => setPdfToolsOpen(null)}
          onExportReady={(res) => {
            setPdfToolsOpen(null);
            setExportResult(res);
          }}
          showToast={showToast}
        />
      )}

      {showSettings && (
        <SettingsModal
          appConfig={appConfig}
          setAppConfig={setAppConfig}
          docCount={documents.length}
          pageCount={documents.reduce((s, d) => s + d.pages.length, 0)}
          storageInfo={
            storageInfo ||
            `đang dùng ${estimatedKB > 1024 ? `${(estimatedKB / 1024).toFixed(1)} MB` : `${estimatedKB} KB`} trên thiết bị`
          }
          canInstallPwa={!!installPrompt}
          onInstallPwa={handleInstallPwa}
          onOpenPrivacy={() => {
            setShowSettings(false);
            setShowPrivacy(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showPrivacy && <PrivacyModal brandName={appConfig.brandName} onClose={() => setShowPrivacy(false)} />}

      {idCardOpen && (
        <IdCardModal
          onClose={() => setIdCardOpen(false)}
          onCreatePage={(dataUrl) => {
            setIdCardOpen(false);
            addOrAppendPages(
              [
                {
                  id: uid('pg'),
                  originalUrl: dataUrl,
                  processedUrl: dataUrl,
                  filter: 'original',
                  filterIntensity: 'medium',
                  flattenBook: false,
                  rotation: 0,
                  pageSize: 'a4',
                  adjustments: { contrast: 0, brightness: 0, detail: 0 },
                  corners: [
                    { x: 0, y: 0 },
                    { x: 1, y: 0 },
                    { x: 1, y: 1 },
                    { x: 0, y: 1 },
                  ],
                  ocrText: '',
                  ocrLines: [],
                  prevOcrText: '',
                },
              ],
              'CCCD 2 mặt A4',
              { forceNewDoc: true }
            );
          }}
        />
      )}

      {wirelessOpen && (
        <WirelessShareModal
          doc={documents[0] || null}
          initialReceiveCode={initialReceiveCode}
          onReceiveDocument={(newDoc) => {
            setDocuments((prev) => [newDoc, ...prev]);
            setActiveDocId(newDoc.id);
            setActivePageIdx(0);
          }}
          onClose={() => {
            setWirelessOpen(false);
            setInitialReceiveCode('');
          }}
          showToast={showToast}
        />
      )}

      {newFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="mb-3 text-base font-bold text-slate-900">Tạo thư mục mới</h3>
            <input
              type="text"
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
              placeholder="Ví dụ: Hợp đồng 2026, Hóa đơn..."
              className="mb-4 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setNewFolderModal(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                onClick={handleCreateFolder}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              >
                Tạo thư mục
              </button>
            </div>
          </div>
        </div>
      )}

      {pdfImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">Nhập tệp PDF thực tế</h3>
            <p className="mt-1 text-xs text-slate-500">Tệp đã chọn: {pdfImportModal.fileName}</p>
            <div className="mt-4 space-y-2">
              {[
                { id: 'auto_optimize', label: 'Tự động dò mép & tối ưu trang scan' },
                { id: 'keep_original', label: 'Giữ nguyên ảnh gốc & lớp chữ của PDF' },
                { id: 'custom', label: 'Tùy chỉnh cắt góc từng trang sau khi nhập' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-sm ${
                    pdfImportMode === opt.id
                      ? 'border-blue-500 bg-blue-50/70 font-medium text-blue-900'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="pdfImportOptionHome"
                    checked={pdfImportMode === opt.id}
                    onChange={() => setPdfImportMode(opt.id)}
                    className="accent-blue-600"
                  />
                  {opt.label}
                </label>
              ))}
            </div>

            {pdfImporting ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-blue-50 p-3 text-xs font-medium text-blue-800">
                <RefreshCw className="h-4 w-4 shrink-0 animate-spin" />
                <span>{pdfImportProgress}</span>
              </div>
            ) : (
              <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                <div className="flex items-start gap-2">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    Hệ thống sẽ kết xuất thật từng trang PDF và tự động giữ lại lớp chữ tiếng Việt có sẵn. Nếu chỉ cần ghép
                    hoặc tách nhanh nhiều tệp, bạn cũng có thể dùng <strong>Bộ công cụ PDF</strong>.
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                disabled={pdfImporting}
                onClick={() => setPdfImportModal(null)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                Bỏ qua tệp
              </button>
              <button
                disabled={pdfImporting}
                onClick={handleConfirmPdfImport}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {pdfImporting ? 'Đang đọc PDF...' : 'Nhập PDF'}
              </button>
            </div>
          </div>
        </div>
      )}

      {exportResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <Check className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Hồ sơ đã sẵn sàng</h3>
            <p className="mt-1 text-sm text-slate-600">
              {exportResult.filename} · {exportResult.pageCount} trang ({exportResult.format})
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                onClick={() => {
                  downloadBlob(exportResult.blob, exportResult.filename);
                  showToast(`Đang tải xuống ${exportResult.filename}`);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
              >
                <Download className="h-4 w-4" />
                Tải về máy
              </button>
              <button
                onClick={() => setExportResult(null)}
                className="py-2 text-sm font-medium text-slate-500 hover:text-slate-800"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl sm:bottom-5 sm:text-sm">
          {toast}
        </div>
      )}
    </div>
  );
}
