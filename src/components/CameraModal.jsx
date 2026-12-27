import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Camera,
  CreditCard,
  FileText,
  Flashlight,
  FlashlightOff,
  Grid3X3,
  Layers,
  Presentation,
  RotateCw,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { uid, downloadBlob, generateSampleDocument } from '../constants.js';
import {
  composeIdCardA4,
  detectCornersFromCanvas,
  detectDocumentCorners,
  renderProcessedPage,
  splitBookSpreadDataUrl,
} from '../utils/imageProcessing.js';
import { analyzeFrame } from '../utils/scanQuality.js';
import { decodeImageFileToDataUrls, loadImage } from '../utils/imageProcessing.js';
import { buildPdfBlob } from '../utils/pdfEngine.js';

const CAMERA_MODES = [
  { id: 'single', label: 'Tài liệu', icon: FileText },
  { id: 'batch', label: 'Hàng loạt', icon: Layers },
  { id: 'book', label: 'Sách (2 trang)', icon: BookOpen },
  { id: 'id_card', label: 'Thẻ CCCD', icon: CreditCard },
  { id: 'whiteboard', label: 'Bảng trắng', icon: Presentation },
];

const QUICK_FILTERS = [
  { id: 'auto', label: 'Tự động' },
  { id: 'admin_pro', label: 'Hành chính Pro' },
  { id: 'magic', label: 'Kỳ diệu' },
  { id: 'shadow_free', label: 'Khử bóng' },
  { id: 'bw_pro', label: 'Đen trắng' },
  { id: 'whiteboard', label: 'Bảng trắng' },
  { id: 'original', label: 'Gốc' },
];

function playShutterClick() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.055);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
    setTimeout(() => ctx.close?.(), 150);
  } catch {}
}

function generateSampleBookSpread() {
  const cv = document.createElement('canvas');
  cv.width = 1600;
  cv.height = 1130;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#f8f5ec';
  ctx.fillRect(0, 0, cv.width, cv.height);

  // Subtle curved spine shadow in center
  const spineGrad = ctx.createLinearGradient(740, 0, 860, 0);
  spineGrad.addColorStop(0, 'rgba(0,0,0,0)');
  spineGrad.addColorStop(0.5, 'rgba(55,48,38,0.22)');
  spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(740, 0, 120, cv.height);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 34px serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHƯƠNG I: GIỚI THIỆU', 400, 130);
  ctx.fillText('CHƯƠNG II: QUY TRÌNH SỐ HÓA', 1200, 130);

  ctx.font = '22px serif';
  ctx.textAlign = 'left';
  const leftLines = [
    'Trang trái (mẫu sách mở đôi):',
    'Chế độ chụp sách tự động chia đôi',
    'vùng ảnh theo đường gáy ở giữa,',
    'làm phẳng bóng tối gáy sách và',
    'sắp xếp thành 2 trang A4 chuẩn.',
    '',
    'Mẹo: Bật hẹn giờ 3s để dùng 2 tay',
    'giữ phẳng mặt sách khi chụp.',
  ];
  const rightLines = [
    'Trang phải (mẫu sách mở đôi):',
    '1. Đặt gáy sách khớp vạch chia giữa.',
    '2. Chọn hướng đọc Trái → Phải hoặc',
    '   Phải → Trái ở thanh trên.',
    '3. Bấm 1 lần để nhận ngay 2 trang',
    '   riêng biệt, sắc nét và cân sáng.',
  ];
  leftLines.forEach((l, i) => ctx.fillText(l, 90, 230 + i * 54));
  rightLines.forEach((l, i) => ctx.fillText(l, 890, 230 + i * 54));
  ctx.textAlign = 'center';
  ctx.font = 'italic 20px serif';
  ctx.fillText('— 12 —', 400, 1050);
  ctx.fillText('— 13 —', 1200, 1050);
  return cv.toDataURL('image/jpeg', 0.92);
}

function generateSampleIdCard(side) {
  const cv = document.createElement('canvas');
  cv.width = 760;
  cv.height = 480;
  const ctx = cv.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 760, 480);
  bg.addColorStop(0, '#e0f2fe');
  bg.addColorStop(1, '#f0fdf4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 760, 480);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 740, 460);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    side === 'front' ? 'CĂN CƯỚC CÔNG DÂN (MẶT TRƯỚC - MẪU)' : 'CĂN CƯỚC CÔNG DÂN (MẶT SAU - MẪU)',
    380,
    66
  );
  ctx.font = '20px sans-serif';
  if (side === 'front') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(52, 120, 170, 225);
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'left';
    ctx.fillText('Số / No: 079200XXXXXX', 255, 165);
    ctx.fillText('Họ và tên: NGUYỄN VĂN MẪU', 255, 220);
    ctx.fillText('Ngày sinh: 01/01/1995', 255, 275);
    ctx.fillText('Quê quán: TP. Hồ Chí Minh', 255, 330);
  } else {
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'left';
    ctx.fillText('Đặc điểm nhận dạng: ......................', 58, 145);
    ctx.fillText('Ngày cấp: 01/06/2024', 58, 198);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(58, 260, 644, 130);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('IDVNM079200XXXXXX<<<<<<<<<<<<<', 82, 318);
    ctx.fillText('9501015M3501012VNM<<<<<<<<<<<8', 82, 358);
  }
  return cv.toDataURL('image/jpeg', 0.92);
}

export default function CameraModal({ initialMode = 'single', onClose, onCaptureComplete, onImportFiles }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const trackRef = useRef(null);
  const prevCornersRef = useRef(null);
  const captureLock = useRef(false);
  const stableRef = useRef(0);
  const nativeInput = useRef(null);
  const [frameQuality,setFrameQuality] = useState(null);
  const [viewAspect,setViewAspect] = useState(1.333);
  const [captureNotice,setCaptureNotice] = useState('');
  const timerIntervalRef = useRef(null);

  const [camError, setCamError] = useState('');
  const [captureMode, setCaptureMode] = useState(initialMode || 'single');
  const [edgeDetect, setEdgeDetect] = useState(initialMode !== 'id_card' && initialMode !== 'book');
  const [autoCapture, setAutoCapture] = useState(false);
  const [pageSize, setPageSize] = useState('a4');
  const [autoFlatten, setAutoFlatten] = useState(true);
  const [oneTapPdf, setOneTapPdf] = useState(false);
  const [liveFilter, setLiveFilter] = useState(
    initialMode === 'whiteboard' ? 'whiteboard' : 'admin_pro'
  );
  const [showGrid, setShowGrid] = useState(true);
  const [showLevel, setShowLevel] = useState(true);
  const [tilt, setTilt] = useState({ x: 0, y: 0, supported: false });
  const [soundOn, setSoundOn] = useState(true);
  const [selfTimer, setSelfTimer] = useState(0); // 0, 3, 5
  const [countdown, setCountdown] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1); // 1, 1.5, 2
  const [hwZoomCap, setHwZoomCap] = useState(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [focusRing, setFocusRing] = useState(null);
  const [shutterFlash, setShutterFlash] = useState(false);

  // Mode-specific states
  const [rightToLeftBook, setRightToLeftBook] = useState(false);
  const [idFrontUrl, setIdFrontUrl] = useState('');
  const [idWatermark, setIdWatermark] = useState('CHỈ DÙNG ĐỂ ĐỐI CHIẾU');
  const [useIdWatermark, setUseIdWatermark] = useState(true);
  const [filmstripOpen, setFilmstripOpen] = useState(false);

  const [liveCorners, setLiveCorners] = useState(null);
  const [steadyFrames, setSteadyFrames] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const [capturedPages, setCapturedPages] = useState([]);
  const [facingMode, setFacingMode] = useState('environment');

  // Switch sensible defaults when changing camera mode
  const handleSelectMode = (mode) => {
    setCaptureMode(mode);
    setSteadyFrames(0);
    setLiveCorners(null);
    if (mode === 'whiteboard') {
      setLiveFilter('whiteboard');
      setEdgeDetect(true);
      setAutoFlatten(true);
    } else if (mode === 'book') {
      setEdgeDetect(false);
      setAutoFlatten(true);
      setLiveFilter('shadow_free');
    } else if (mode === 'id_card') {
      setEdgeDetect(false);
      setAutoCapture(false);
      setLiveFilter('auto');
    } else {
      setEdgeDetect(true);
      setLiveFilter((prev) => (prev === 'whiteboard' ? 'admin_pro' : prev));
    }
  };

  useEffect(() => {
    let active = true;
    async function startCamera() {
      setCamError('');setCaptureNotice('');setFrameQuality(null);stableRef.current=0;prevCornersRef.current=null;
      setTorchOn(false);
      setTorchSupported(false);
      setHwZoomCap(null);
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Trình duyệt hiện tại không hỗ trợ truy cập camera trực tiếp.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 3840 }, height: { ideal: 2160 }, aspectRatio: { ideal: 4/3 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        trackRef.current = track;
        if (track && typeof track.getCapabilities === 'function') {
          try {
            const caps = track.getCapabilities();
            if (caps.torch) setTorchSupported(true);
            const advanced={};
            if(caps.focusMode?.includes('continuous')) advanced.focusMode='continuous';
            if(caps.exposureMode?.includes('continuous')) advanced.exposureMode='continuous';
            if(caps.whiteBalanceMode?.includes('continuous')) advanced.whiteBalanceMode='continuous';
            if(Object.keys(advanced).length) await track.applyConstraints({advanced:[advanced]}).catch(()=>{});
            if (caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number') {
              setHwZoomCap(caps.zoom);
            }
          } catch {}
        }
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        if (active) {
          setCamError(
            err?.message ||
              'Không thể mở camera trên thiết bị này. Bạn có thể chụp thử trang mẫu cho từng chế độ hoặc nhập ảnh từ máy.'
          );
        }
      }
    }
    startCamera();
    return () => {
      active = false;
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      trackRef.current = null;
    };
  }, [facingMode]);

  // Device orientation spirit level
  useEffect(() => {
    if (!showLevel || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    const onOrient = (e) => {
      if (typeof e.beta === 'number' && typeof e.gamma === 'number') {
        const clampedX = Math.max(-25, Math.min(25, e.gamma));
        const clampedY = Math.max(-25, Math.min(25, e.beta));
        setTilt({ x: clampedX, y: clampedY, supported: true });
      }
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [showLevel]);

  const toggleTorch = async () => {
    const track = trackRef.current;
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {}
  };

  const handleCycleZoom = async () => {
    if (!hwZoomCap) {setCaptureNotice('Camera không có zoom quang/thiết bị. Đưa máy gần giấy để giữ độ nét.');return;}
    const next = zoomLevel === 1 ? 1.5 : zoomLevel === 1.5 ? 2 : 1;
    setZoomLevel(next);
    const track = trackRef.current;
    if (track && hwZoomCap) {
      const target = Math.min(hwZoomCap.max, Math.max(hwZoomCap.min, next));
      try {
        await track.applyConstraints({ advanced: [{ zoom: target }] });
      } catch {}
    }
  };

  const handleTapFocus = async (e) => {
    if (camError) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCaptureNotice('');setFocusRing({ x, y, key: Date.now() });
    setTimeout(() => setFocusRing(null), 900);

    const track = trackRef.current;
    if (track && typeof track.applyConstraints === 'function') {
      try {
        const caps = track.getCapabilities?.();
        if (caps?.focusMode?.includes?.('single-shot')) {
          await track.applyConstraints({
            advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: x / 100, y: y / 100 }] }],
          });
        }
      } catch {}
    }
  };

  const grabVideoFrameDataUrl = (cropCardFrame = false) => {
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0) return null;
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    // If hardware zoom is unavailable, crop center according to digital zoomLevel
    const digitalZoom = hwZoomCap ? 1 : zoomLevel;
    const srcW = vw / digitalZoom;
    const srcH = vh / digitalZoom;
    const srcX = (vw - srcW) / 2;
    const srcY = (vh - srcH) / 2;

    if (cropCardFrame) {
      // Crop center ISO ID-1 aspect ratio (85.6 × 54 ≈ 1.585)
      const targetRatio = 1.585;
      let cw = srcW * 0.78;
      let ch = cw / targetRatio;
      if (ch > srcH * 0.72) {
        ch = srcH * 0.72;
        cw = ch * targetRatio;
      }
      const cx = srcX + (srcW - cw) / 2;
      const cy = srcY + (srcH - ch) / 2;
      const cv = document.createElement('canvas');
      cv.width = Math.round(cw);
      cv.height = Math.round(ch);
      cv.getContext('2d').drawImage(video, cx, cy, cw, ch, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', 0.94);
    }

    const cv = document.createElement('canvas');
    cv.width = Math.round(srcW);
    cv.height = Math.round(srcH);
    cv.getContext('2d').drawImage(video, srcX, srcY, srcW, srcH, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.94);
  };

  const takeHighRes = async (cropCard = false) => {
    const track = trackRef.current;
    if (track && typeof ImageCapture !== 'undefined' && !cropCard) {
      try {
        const capture = new ImageCapture(track);
        let opts = {};
        try {
          const caps = await capture.getPhotoCapabilities();
          if (caps.imageWidth?.max && caps.imageHeight?.max) {
            const shrink = Math.min(1, 4600/Math.max(caps.imageWidth.max,caps.imageHeight.max));
            const stepW = caps.imageWidth.step || 1,stepH = caps.imageHeight.step || 1;
            opts = {imageWidth: Math.max(caps.imageWidth.min || 1,Math.floor(caps.imageWidth.max*shrink/stepW)*stepW),
              imageHeight: Math.max(caps.imageHeight.min || 1,Math.floor(caps.imageHeight.max*shrink/stepH)*stepH)};
          }
        } catch {}
        let blob;
        try { blob = await capture.takePhoto(opts); } catch { blob = await capture.takePhoto(); }
        if(blob?.size) {
          const url=await new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(blob);});
          const photo=await loadImage(url);
          if(photo.naturalWidth*photo.naturalHeight >= (videoRef.current?.videoWidth||0)*(videoRef.current?.videoHeight||0)*.9) {
            setCaptureNotice('Ảnh tĩnh '+photo.naturalWidth+' × '+photo.naturalHeight);return url;
          }
        }
      }catch{}
    }
    setCaptureNotice('Đã sử dụng khung hình camera. Dùng Camera gốc để có độ nét cao hơn.');
    return grabVideoFrameDataUrl(cropCard);
  };

  const buildPageObj = async (rawUrl, overrides = {}) => {
    const source=await loadImage(rawUrl);
    const detected = edgeDetect && !overrides.skipDetect && !overrides.corners ? await detectDocumentCorners(rawUrl) : null;
    const useCorners =
      overrides.corners ||
      (edgeDetect && !overrides.skipDetect
        ? detected.corners
        : [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 1, y: 1 },
            { x: 0, y: 1 },
          ]);

    const pg = {
      id: uid('pg'),
      originalUrl: rawUrl,
      sourceWidth:source.naturalWidth, sourceHeight:source.naturalHeight, cropDetected:detected?.detected ?? null,
      processedUrl: rawUrl,
      filter: overrides.filter || liveFilter || 'admin_pro',
      filterIntensity: 'medium',
      flattenBook: overrides.flattenBook ?? autoFlatten,
      rotation: 0,
      pageSize: overrides.pageSize || pageSize,
      adjustments: overrides.adjustments || { contrast: 0, brightness: 0, detail: 20 },
      corners: useCorners,
      ocrText: overrides.sampleOcr || '',
      ocrLines: [],
      prevOcrText: '',
      sampleOcr: overrides.sampleOcr || '',
    };
    try {
      const rendered = await renderProcessedPage(pg, 1600);
      pg.processedUrl = rendered.toDataURL('image/jpeg', 0.92);
    } catch {}
    return pg;
  };

  const performCapture = useCallback(async (nativeUrl = '', demo = false) => {
    if (captureLock.current) return;
    if (!nativeUrl && !demo && !(videoRef.current?.videoWidth>0)) { setCaptureNotice('Camera chưa sẵn sàng. Hãy dùng Camera gốc hoặc thử lại.');return; }
    captureLock.current=true;
    setCapturing(true);
    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 140);
    if (soundOn) playShutterClick();

    try {
      const hasLiveVideo = !demo && !!(videoRef.current && videoRef.current.videoWidth > 0);

      // ===== MODE: ID CARD (2-step front + back -> A4) =====
      if (captureMode === 'id_card') {
        if (!idFrontUrl) {
          const front = nativeUrl || (hasLiveVideo ? await takeHighRes(true) : generateSampleIdCard('front'));
          setIdFrontUrl(front);
          return;
        }
        const back = nativeUrl || (hasLiveVideo ? await takeHighRes(true) : generateSampleIdCard('back'));
        const composedUrl = await composeIdCardA4(
          idFrontUrl,
          back,
          useIdWatermark ? idWatermark : ''
        );
        const page = {
          id: uid('pg'),
          originalUrl: composedUrl,
          processedUrl: composedUrl,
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
        };
        setIdFrontUrl('');
        onCaptureComplete([page], 'CCCD 2 mặt A4');
        return;
      }

      // ===== MODE: BOOK (1 click -> 2 split & flattened pages) =====
      if (captureMode === 'book') {
        const spreadUrl = nativeUrl || (hasLiveVideo ? await takeHighRes(false) : generateSampleBookSpread());
        const [firstHalf, secondHalf] = await splitBookSpreadDataUrl(spreadUrl, 0.5, rightToLeftBook);
        const p1 = await buildPageObj(firstHalf, {
          skipDetect: true,
          flattenBook: true,
          filter: liveFilter === 'original' ? 'shadow_free' : liveFilter,
          pageSize: 'a4',
        });
        const p2 = await buildPageObj(secondHalf, {
          skipDetect: true,
          flattenBook: true,
          filter: liveFilter === 'original' ? 'shadow_free' : liveFilter,
          pageSize: 'a4',
        });
        setCapturedPages((prev) => [...prev, p1, p2]);
        return;
      }

      // ===== MODE: SINGLE / BATCH / WHITEBOARD =====
      let rawUrl = '';
      let sampleOcr = '';
      if (nativeUrl) { rawUrl=nativeUrl; } else if (hasLiveVideo) {
        rawUrl = await takeHighRes(false);
      } else {
        const sample = generateSampleDocument(capturedPages.length % 2 === 0 ? 1 : 2);
        rawUrl = sample.dataUrl;
        sampleOcr = sample.sampleOcr;
      }

      const newPage = await buildPageObj(rawUrl, {
        filter: captureMode === 'whiteboard' ? 'whiteboard' : liveFilter,
        sampleOcr,
      });

      setSteadyFrames(0);
      if (captureMode === 'single' || captureMode === 'whiteboard') {
        if (oneTapPdf) {
          try {
            const pdfBlob = await buildPdfBlob([newPage], {
              qualityId: 'uhd',
              pdfSizeMode: 'a4',
              searchable: false,
            });
            downloadBlob(pdfBlob, `Quet_A4_${Date.now().toString().slice(-6)}.pdf`);
          } catch {}
        }
        onCaptureComplete([newPage], captureMode === 'whiteboard' ? 'Bảng trắng' : 'Bản quét');
      } else {
        setCapturedPages((prev) => [...prev, newPage]);
      }
    } catch(err) { setCaptureNotice(err?.message || 'Không xử lý được ảnh, vui lòng thử lại.'); } finally {
      captureLock.current=false;
      setCapturing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    capturing,
    soundOn,
    captureMode,
    idFrontUrl,
    useIdWatermark,
    idWatermark,
    rightToLeftBook,
    liveFilter,
    capturedPages.length,
    edgeDetect,
    liveCorners,
    autoFlatten,
    pageSize,
    oneTapPdf,
    hwZoomCap,
    zoomLevel,
    onCaptureComplete,
  ]);

  const triggerShutter = useCallback(() => {
    if (capturing || countdown > 0) return;
    if (selfTimer > 0) {
      setCountdown(selfTimer);
      let remaining = selfTimer;
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
          setCountdown(0);
          performCapture();
        } else {
          setCountdown(remaining);
        }
      }, 1000);
    } else {
      performCapture();
    }
  }, [capturing, countdown, selfTimer, performCapture]);

  // Live 4-corner detection & steady-hand auto-capture
  useEffect(() => {
    if (!edgeDetect || camError || captureMode === 'id_card' || captureMode === 'book') {
      setLiveCorners(null);
      return;
    }
    const probe = document.createElement('canvas');
    const timer = setInterval(() => {
      const video = videoRef.current;
      if (!video || video.videoWidth < 64 || video.videoHeight < 64) return;
      const scale = Math.min(1, 400 / Math.max(video.videoWidth, video.videoHeight));
      setViewAspect(video.videoWidth/video.videoHeight);
      probe.width = Math.max(32, Math.round(video.videoWidth * scale));
      probe.height = Math.max(32, Math.round(video.videoHeight * scale));
      probe.getContext('2d', { willReadFrequently: true }).drawImage(video, 0, 0, probe.width, probe.height);

      const quality = analyzeFrame(probe);setFrameQuality(quality);
      const res = detectCornersFromCanvas(probe);
      if (res.detected) {
        setLiveCorners(res.corners);
        if (autoCapture && quality.ready && res.confidence >= .54 && !captureLock.current && prevCornersRef.current && countdown === 0) {
          const maxShift = res.corners.reduce(
            (acc, pt, idx) =>
              Math.max(acc, Math.hypot(pt.x - prevCornersRef.current[idx].x, pt.y - prevCornersRef.current[idx].y)),
            0
          );
          if (maxShift < 0.018) {
            stableRef.current++;
            setSteadyFrames(stableRef.current);
            if(stableRef.current>=3){stableRef.current=0;setSteadyFrames(0);performCapture();}
          } else {stableRef.current=0;setSteadyFrames(0);}
        } else {stableRef.current=0;setSteadyFrames(0);}
        prevCornersRef.current = res.corners;
      } else {
        setLiveCorners(null);
        setSteadyFrames(0);
        prevCornersRef.current = null;stableRef.current=0;
      }
    }, 460);
    return () => clearInterval(timer);
  }, [edgeDetect, camError, captureMode, autoCapture, countdown, performCapture]);

  const rotateBatchPage = async (idx) => {
    const pg = capturedPages[idx];
    if (!pg) return;
    const rotated = { ...pg, rotation: ((pg.rotation || 0) + 90) % 360 };
    try {
      const cv = await renderProcessedPage(rotated, 1400);
      rotated.processedUrl = cv.toDataURL('image/jpeg', 0.9);
    } catch {}
    setCapturedPages((prev) => prev.map((p, i) => (i === idx ? rotated : p)));
  };

  const deleteBatchPage = (idx) => {
    setCapturedPages((prev) => prev.filter((_, i) => i !== idx));
  };

  const isMultiCaptureMode = captureMode === 'batch' || captureMode === 'book';
  const isLevelFlat = tilt.supported && Math.hypot(tilt.x, tilt.y) < 3.5;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-800" title="Đóng camera">
            <X className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold">
            {captureMode === 'book'
              ? 'Chụp sách 2 trang'
              : captureMode === 'id_card'
              ? idFrontUrl
                ? 'CCCD · Bước 2/2: Mặt sau'
                : 'CCCD · Bước 1/2: Mặt trước'
              : captureMode === 'whiteboard'
              ? 'Quét bảng trắng'
              : captureMode === 'batch'
              ? `Chụp hàng loạt (${capturedPages.length})`
              : 'Quét tài liệu'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs">
          {torchSupported && (
            <button
              onClick={toggleTorch}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 font-medium ${
                torchOn ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
              }`}
              title="Bật/tắt đèn flash"
            >
              {torchOn ? <Flashlight className="h-3.5 w-3.5" /> : <FlashlightOff className="h-3.5 w-3.5" />}
              Flash
            </button>
          )}
          <button
            onClick={handleCycleZoom}
            className="rounded-full bg-slate-800 px-2.5 py-1.5 font-semibold text-slate-100 hover:bg-slate-700"
            title="Chuyển mức phóng đại camera"
          >
            {zoomLevel}×
          </button>
          <button
            onClick={() => setSelfTimer((t) => (t === 0 ? 3 : t === 3 ? 5 : 0))}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 font-medium ${
              selfTimer > 0 ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
            title="Hẹn giờ chụp"
          >
            <Timer className="h-3.5 w-3.5" />
            {selfTimer > 0 ? `${selfTimer}s` : 'Hẹn giờ'}
          </button>
          <button
            onClick={() => setShowGrid((v) => !v)}
            className={`rounded-full p-1.5 ${showGrid ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'}`}
            title="Lưới căn chỉnh 3×3"
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setSoundOn((v) => !v)}
            className={`rounded-full p-1.5 ${soundOn ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-400'}`}
            title="Âm thanh chụp"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          {captureMode !== 'id_card' && captureMode !== 'book' && (
            <>
              <button
                onClick={() => setEdgeDetect((v) => !v)}
                className={`rounded-full px-2.5 py-1.5 font-medium ${
                  edgeDetect ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                Dò mép
              </button>
              <button
                onClick={() => setAutoCapture((v) => !v)}
                className={`rounded-full px-2.5 py-1.5 font-medium ${
                  autoCapture ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                Tự chụp
              </button>
            </>
          )}

          {captureMode === 'book' && (
            <button
              onClick={() => setRightToLeftBook((v) => !v)}
              className="rounded-full bg-amber-500/90 px-2.5 py-1.5 font-semibold text-slate-950"
            >
              {rightToLeftBook ? 'Đọc: Phải → Trái' : 'Đọc: Trái → Phải'}
            </button>
          )}

          {(captureMode === 'single' || captureMode === 'whiteboard') && (
            <button
              onClick={() => setOneTapPdf((v) => !v)}
              className={`rounded-full px-2.5 py-1.5 font-medium ${
                oneTapPdf ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              1 chạm PDF: {oneTapPdf ? 'Bật' : 'Tắt'}
            </button>
          )}

          <button
            onClick={() => setAutoFlatten((v) => !v)}
            className={`hidden rounded-full px-2.5 py-1.5 font-medium sm:inline-block ${
              autoFlatten ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Làm phẳng
          </button>

          <select
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value)}
            className="hidden rounded-full bg-slate-800 px-2.5 py-1.5 text-white outline-none md:inline-block"
          >
            <option value="a4">A4</option>
            <option value="auto">Tự nhận</option>
            <option value="original">Gốc</option>
          </select>

          <button
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            className="rounded-full bg-slate-800 px-2.5 py-1.5 text-slate-200 hover:bg-slate-700"
          >
            Đổi cam
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900 text-xs">
        <span className={frameQuality?.ready?'text-emerald-300':'text-amber-200'}>{captureNotice || frameQuality?.message || 'Đặt đủ 4 mép giấy vào camera'}</span>
        <input ref={nativeInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={async e=>{
          const file=e.target.files?.[0];e.target.value='';if(!file)return;
          try {const [url]=await decodeImageFileToDataUrls(file);if(url)await performCapture(url);}
          catch(err){setCaptureNotice(err?.message||'Không đọc được ảnh');}
        }}/>
        <button disabled={capturing} onClick={()=>nativeInput.current?.click()} className="shrink-0 rounded-lg bg-emerald-700 px-3 py-1.5 text-white">Camera gốc · HD</button>
      </div>
      {/* Live Viewfinder */}
      <div
        onClick={handleTapFocus}
        className="relative flex flex-1 items-center justify-center overflow-hidden bg-black"
      >
        {shutterFlash && <div className="pointer-events-none absolute inset-0 z-30 bg-white/80" />}

        {countdown > 0 && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/35">
            <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-slate-900/80 text-6xl font-bold text-white shadow-2xl">
              {countdown}
            </div>
          </div>
        )}

        {focusRing && (
          <div
            key={focusRing.key}
            style={{ left: `${focusRing.x}%`, top: `${focusRing.y}%` }}
            className="pointer-events-none absolute z-20 h-14 w-14 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-lg border-2 border-amber-400"
          />
        )}

        {camError ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-4 max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center"
          >
            <Camera className="mx-auto mb-3 h-10 w-10 text-blue-400" />
            <h4 className="mb-1 text-base font-semibold">Camera chưa sẵn sàng</h4>
            <p className="mb-4 text-sm text-slate-400">{camError}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={()=>performCapture('',true)}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
              >
                {captureMode === 'book'
                  ? 'Chụp thử sách 2 trang mẫu'
                  : captureMode === 'id_card'
                  ? idFrontUrl
                    ? 'Chụp thử mặt sau CCCD'
                    : 'Chụp thử mặt trước CCCD'
                  : 'Chụp thử trang mẫu A4'}
              </button>
              <button
                onClick={() => {
                  onClose();
                  onImportFiles();
                }}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
              >
                Nhập ảnh từ máy
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={!hwZoomCap && zoomLevel > 1 ? { transform: `scale(${zoomLevel})` } : undefined}
              className="h-full w-full object-contain transition-transform duration-200"
            />

            {/* 3x3 Rule-of-thirds alignment grid */}
            {showGrid && (
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-25">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="border border-white/60" />
                ))}
              </div>
            )}

            {/* Spirit level indicator */}
            {showLevel && tilt.supported && (
              <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className={`relative h-14 w-14 rounded-full border-2 ${isLevelFlat ? 'border-emerald-400' : 'border-white/50'}`}>
                  <div
                    style={{
                      transform: `translate(${Math.max(-18, Math.min(18, tilt.x))}px, ${Math.max(-18, Math.min(18, tilt.y))}px)`,
                    }}
                    className={`absolute left-1/2 top-1/2 h-3 w-3 -ml-1.5 -mt-1.5 rounded-full transition-transform ${
                      isLevelFlat ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-amber-400/90'
                    }`}
                  />
                </div>
              </div>
            )}

            {/* Book 2-page split guide overlay */}
            {captureMode === 'book' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-12">
                <div className="relative flex h-full w-full max-w-4xl items-center border-2 border-amber-400/80 rounded-xl shadow-[0_0_0_9999px_rgba(0,0,0,0.3)]">
                  <div className="flex-1 text-center text-xs font-semibold text-amber-200 drop-shadow">
                    {rightToLeftBook ? 'Trang sau (2)' : 'Trang trái (1)'}
                  </div>
                  <div className="h-full w-0.5 border-l-2 border-dashed border-amber-400" />
                  <div className="flex-1 text-center text-xs font-semibold text-amber-200 drop-shadow">
                    {rightToLeftBook ? 'Trang đầu (1)' : 'Trang phải (2)'}
                  </div>
                </div>
              </div>
            )}

            {/* ISO ID Card 2-step guide overlay */}
            {captureMode === 'id_card' && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
                <div className="flex w-full max-w-md aspect-[1.585/1] items-center justify-center rounded-2xl border-2 border-dashed border-emerald-400 bg-emerald-400/5 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
                  <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-emerald-300">
                    {idFrontUrl ? 'Đặt MẶT SAU thẻ vào khung' : 'Đặt MẶT TRƯỚC thẻ vào khung'}
                  </span>
                </div>
              </div>
            )}

            {/* Live edge detection polygon overlay */}
            {edgeDetect && captureMode !== 'id_card' && captureMode !== 'book' && (
              <div className="pointer-events-none absolute inset-0">
                {liveCorners ? (
                  <svg viewBox={`0 0 ${100*viewAspect} 100`} preserveAspectRatio="xMidYMid meet" className="h-full w-full">
                    <polygon
                      points={liveCorners.map((c) => `${c.x * 100 * viewAspect},${c.y * 100}`).join(' ')}
                      fill="rgba(16, 185, 129, 0.16)"
                      stroke="#10b981"
                      strokeWidth="0.7"
                    />
                    {liveCorners.map((c, idx) => (
                      <circle key={idx} cx={c.x * 100 * viewAspect} cy={c.y * 100} r="1.4" fill="#10b981" stroke="#ffffff" strokeWidth="0.4" />
                    ))}
                  </svg>
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-8 sm:p-14">
                    <div className="h-full w-full max-w-md rounded-xl border-2 border-dashed border-blue-400/70 bg-blue-500/5 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]" />
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Contextual status hint pill */}
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/85 px-3.5 py-1 text-xs font-medium text-white backdrop-blur">
          {capturing
            ? 'Đang xử lý & căn chuẩn trang...'
            : captureMode === 'id_card'
            ? idFrontUrl
              ? 'Đã chụp mặt trước! Hãy lật thẻ & chụp mặt sau.'
              : 'Căn mặt trước CCCD vừa khung chữ nhật xanh.'
            : captureMode === 'book'
            ? 'Căn gáy sách vào đường kẻ giữa — 1 lần bấm tách 2 trang A4.'
            : liveCorners
            ? steadyFrames > 0
              ? `Giữ yên máy — tự chụp (${steadyFrames}/3)...`
              : (frameQuality?.ready ? 'Đủ 4 góc — sẵn sàng chụp' : (frameQuality?.message || 'Đang kiểm tra độ nét'))
            : 'Đưa tài liệu vào khung hoặc chạm màn hình để lấy nét'}
        </div>

        {/* ID card watermark toggle floating bar */}
        {captureMode === 'id_card' && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2 rounded-xl bg-slate-900/85 px-3 py-1.5 text-[11px] backdrop-blur"
          >
            <label className="flex items-center gap-1.5 font-medium text-slate-200">
              <input
                type="checkbox"
                checked={useIdWatermark}
                onChange={(e) => setUseIdWatermark(e.target.checked)}
                className="rounded accent-emerald-500"
              />
              Đóng dấu mờ bảo vệ:
            </label>
            <input
              type="text"
              value={idWatermark}
              onChange={(e) => setIdWatermark(e.target.value)}
              disabled={!useIdWatermark}
              className="w-40 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-white outline-none disabled:opacity-40"
            />
          </div>
        )}
      </div>

      {/* Live Quick Filter Bar (non-ID modes) */}
      {captureMode !== 'id_card' && (
        <div className="flex items-center justify-center gap-1.5 overflow-x-auto border-t border-slate-800/80 bg-slate-900/95 px-3 py-2">
          {QUICK_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setLiveFilter(f.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                liveFilter === f.id
                  ? 'bg-blue-600 text-white shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Collapsible Batch / Book Filmstrip Drawer */}
      {filmstripOpen && isMultiCaptureMode && capturedPages.length > 0 && (
        <div className="border-t border-slate-800 bg-slate-900 px-3 py-2.5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200">Các trang đã chụp ({capturedPages.length})</span>
            <button onClick={() => setFilmstripOpen(false)} className="text-slate-400 hover:text-white">
              Thu gọn
            </button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {capturedPages.map((pg, idx) => (
              <div key={pg.id} className="relative shrink-0 rounded-lg border border-slate-700 bg-slate-800 p-1">
                <img
                  src={pg.processedUrl || pg.originalUrl}
                  alt={`Trang ${idx + 1}`}
                  className="h-20 w-14 rounded object-cover"
                />
                <span className="absolute left-1.5 top-1.5 rounded bg-black/75 px-1 text-[10px] font-bold">
                  {idx + 1}
                </span>
                <div className="mt-1 flex justify-between gap-1">
                  <button
                    onClick={() => rotateBatchPage(idx)}
                    className="rounded bg-slate-700 p-1 text-slate-200 hover:bg-slate-600"
                    title="Xoay 90°"
                  >
                    <RotateCw className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => deleteBatchPage(idx)}
                    className="rounded bg-rose-900/80 p-1 text-rose-200 hover:bg-rose-700"
                    title="Xóa ảnh"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Mode Switcher & Shutter Controls */}
      <div className="border-t border-slate-800 bg-slate-950 px-3 py-3">
        {/* 5 CamScanner Modes */}
        <div className="mx-auto mb-3 flex max-w-xl items-center justify-center gap-1 overflow-x-auto">
          {CAMERA_MODES.map((m) => {
            const Icon = m.icon;
            const active = captureMode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => handleSelectMode(m.id)}
                className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active ? 'bg-white text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Shutter Row */}
        <div className="mx-auto flex max-w-xl items-center justify-between px-2">
          {/* Left slot: thumbnail / front card preview / import */}
          <div className="flex min-w-[96px] items-center">
            {captureMode === 'id_card' && idFrontUrl ? (
              <div className="relative">
                <img src={idFrontUrl} alt="Mặt trước" className="h-12 w-18 rounded border-2 border-emerald-400 object-cover" />
                <button
                  onClick={() => setIdFrontUrl('')}
                  className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-white"
                  title="Chụp lại mặt trước"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ) : isMultiCaptureMode && capturedPages.length > 0 ? (
              <button
                onClick={() => setFilmstripOpen((v) => !v)}
                className="relative flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 p-1 pr-2.5 text-xs hover:bg-slate-700"
              >
                <img
                  src={capturedPages[capturedPages.length - 1].processedUrl || capturedPages[capturedPages.length - 1].originalUrl}
                  alt="Xem lại"
                  className="h-10 w-8 rounded object-cover"
                />
                <span className="font-bold text-emerald-400">{capturedPages.length}</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  onClose();
                  onImportFiles();
                }}
                className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                Nhập ảnh
              </button>
            )}
          </div>

          {/* Center shutter button with auto-capture progress ring */}
          <button
            onClick={triggerShutter}
            disabled={capturing}
            className={`relative flex h-16 w-16 items-center justify-center rounded-full border-4 transition hover:scale-105 active:scale-95 ${
              steadyFrames > 0 ? 'border-emerald-400 bg-emerald-600' : 'border-white bg-blue-600'
            } shadow-lg disabled:opacity-60`}
            title="Chụp"
          >
            {steadyFrames > 0 ? (
              <span className="text-lg font-bold text-white">{steadyFrames}/3</span>
            ) : (
              <Camera className="h-7 w-7 text-white" />
            )}
          </button>

          {/* Right slot: Done button */}
          <div className="flex min-w-[96px] justify-end">
            {isMultiCaptureMode ? (
              <button
                disabled={capturedPages.length === 0}
                onClick={() =>
                  onCaptureComplete(
                    capturedPages,
                    captureMode === 'book' ? 'Bản quét sách' : 'Bản quét hàng loạt'
                  )
                }
                className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                Xong ({capturedPages.length})
              </button>
            ) : (
              <span className="text-right text-[11px] text-slate-400">
                {captureMode === 'id_card' ? (idFrontUrl ? 'Chụp mặt sau' : 'Chụp mặt trước') : '1 trang'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
