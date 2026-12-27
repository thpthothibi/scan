import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, X } from 'lucide-react';
import { uid, downloadBlob, generateSampleDocument } from '../constants.js';
import { detectCornersFromCanvas, detectDocumentCorners, renderProcessedPage } from '../utils/imageProcessing.js';
import { buildPdfBlob } from '../utils/pdfEngine.js';

export default function CameraModal({ onClose, onCaptureComplete, onImportFiles }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const prevCornersRef = useRef(null);

  const [camError, setCamError] = useState('');
  const [captureMode, setCaptureMode] = useState('single');
  const [edgeDetect, setEdgeDetect] = useState(true);
  const [autoCapture, setAutoCapture] = useState(false);
  const [pageSize, setPageSize] = useState('a4');
  const [autoFlatten, setAutoFlatten] = useState(true);
  const [oneTapPdf, setOneTapPdf] = useState(true);
  const [liveCorners, setLiveCorners] = useState(null);
  const [steadyFrames, setSteadyFrames] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const [batchPages, setBatchPages] = useState([]);
  const [facingMode, setFacingMode] = useState('environment');

  useEffect(() => {
    let active = true;
    async function startCamera() {
      setCamError('');
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Trình duyệt hiện tại không hỗ trợ truy cập camera trực tiếp.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        if (active) {
          setCamError(
            err?.message || 'Không thể mở camera trên thiết bị này. Bạn có thể chụp thử trang mẫu hoặc nhập ảnh từ máy.'
          );
        }
      }
    }
    startCamera();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [facingMode]);

  const handleCapture = useCallback(async () => {
    if (capturing) return;
    setCapturing(true);
    try {
      let dataUrl = '';
      let sampleOcr = '';
      if (videoRef.current && videoRef.current.videoWidth > 0) {
        const cv = document.createElement('canvas');
        cv.width = videoRef.current.videoWidth;
        cv.height = videoRef.current.videoHeight;
        cv.getContext('2d').drawImage(videoRef.current, 0, 0);
        dataUrl = cv.toDataURL('image/jpeg', 0.94);
      } else {
        const sample = generateSampleDocument(batchPages.length % 2 === 0 ? 1 : 2);
        dataUrl = sample.dataUrl;
        sampleOcr = sample.sampleOcr;
      }

      let corners = [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ];
      if (edgeDetect) {
        corners = liveCorners || (await detectDocumentCorners(dataUrl)).corners;
      }

      const newPage = {
        id: uid('pg'),
        originalUrl: dataUrl,
        processedUrl: dataUrl,
        filter: 'magic',
        filterIntensity: 'medium',
        flattenBook: autoFlatten,
        rotation: 0,
        pageSize,
        adjustments: { contrast: 6, brightness: 0, detail: 18 },
        corners,
        ocrText: sampleOcr,
        ocrLines: [],
        prevOcrText: '',
        sampleOcr,
      };

      try {
        const rendered = await renderProcessedPage(newPage, 1600);
        newPage.processedUrl = rendered.toDataURL('image/jpeg', 0.92);
      } catch {}

      setSteadyFrames(0);
      if (captureMode === 'single') {
        if (oneTapPdf) {
          try {
            const pdfBlob = await buildPdfBlob([newPage], {
              qualityId: 'hd',
              pdfSizeMode: 'a4',
              searchable: false,
            });
            downloadBlob(pdfBlob, `Quet_A4_${Date.now().toString().slice(-6)}.pdf`);
          } catch {}
        }
        onCaptureComplete([newPage]);
      } else {
        setBatchPages((prev) => [...prev, newPage]);
      }
    } finally {
      setCapturing(false);
    }
  }, [
    capturing,
    batchPages.length,
    edgeDetect,
    liveCorners,
    autoFlatten,
    pageSize,
    captureMode,
    oneTapPdf,
    onCaptureComplete,
  ]);

  useEffect(() => {
    if (!edgeDetect || camError) {
      setLiveCorners(null);
      return;
    }
    const probe = document.createElement('canvas');
    const timer = setInterval(() => {
      const video = videoRef.current;
      if (!video || video.videoWidth < 64 || video.videoHeight < 64) return;
      const scale = Math.min(1, 220 / Math.max(video.videoWidth, video.videoHeight));
      probe.width = Math.max(32, Math.round(video.videoWidth * scale));
      probe.height = Math.max(32, Math.round(video.videoHeight * scale));
      probe.getContext('2d', { willReadFrequently: true }).drawImage(video, 0, 0, probe.width, probe.height);

      const res = detectCornersFromCanvas(probe);
      if (res.detected) {
        setLiveCorners(res.corners);
        if (autoCapture && prevCornersRef.current) {
          const maxShift = res.corners.reduce(
            (acc, pt, idx) => Math.max(acc, Math.hypot(pt.x - prevCornersRef.current[idx].x, pt.y - prevCornersRef.current[idx].y)),
            0
          );
          if (maxShift < 0.03) {
            setSteadyFrames((prev) => {
              const next = prev + 1;
              if (next >= 3) {
                handleCapture();
                return 0;
              }
              return next;
            });
          } else {
            setSteadyFrames(0);
          }
        }
        prevCornersRef.current = res.corners;
      } else {
        setLiveCorners(null);
        setSteadyFrames(0);
        prevCornersRef.current = null;
      }
    }, 380);
    return () => clearInterval(timer);
  }, [edgeDetect, camError, autoCapture, handleCapture]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold">Quét tài liệu · HD 1×</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => setEdgeDetect((v) => !v)}
            className={`rounded-full px-3 py-1.5 font-medium transition ${
              edgeDetect ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Dò mép: {edgeDetect ? 'Bật' : 'Tắt'}
          </button>
          <button
            onClick={() => setAutoCapture((v) => !v)}
            className={`rounded-full px-3 py-1.5 font-medium transition ${
              autoCapture ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Tự chụp: {autoCapture ? 'Bật' : 'Tắt'}
          </button>
          <button
            onClick={() => setAutoFlatten((v) => !v)}
            className={`rounded-full px-3 py-1.5 font-medium transition ${
              autoFlatten ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Tự làm phẳng: {autoFlatten ? 'Bật' : 'Tắt'}
          </button>
          <button
            onClick={() => setOneTapPdf((v) => !v)}
            className={`rounded-full px-3 py-1.5 font-medium transition ${
              oneTapPdf ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            1 chạm tải PDF A4: {oneTapPdf ? 'Bật' : 'Tắt'}
          </button>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value)}
            className="rounded-full bg-slate-800 px-3 py-1.5 text-xs text-white outline-none"
          >
            <option value="auto">Tự nhận (ưu tiên A4)</option>
            <option value="a4">A4 (210 × 297 mm)</option>
            <option value="original">Giữ tỷ lệ ảnh</option>
          </select>
          <button
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            className="rounded-full bg-slate-800 px-3 py-1.5 text-slate-200 hover:bg-slate-700"
          >
            Đổi camera
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {camError ? (
          <div className="mx-4 max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
            <Camera className="mx-auto mb-3 h-10 w-10 text-blue-400" />
            <h4 className="mb-1 text-base font-semibold">Camera chưa sẵn sàng</h4>
            <p className="mb-4 text-sm text-slate-400">{camError}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={handleCapture}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
              >
                Chụp thử trang mẫu A4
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
            <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-contain" />
            {edgeDetect && (
              <div className="pointer-events-none absolute inset-0">
                {liveCorners ? (
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
                    <polygon
                      points={liveCorners.map((c) => `${c.x * 100},${c.y * 100}`).join(' ')}
                      fill="rgba(16, 185, 129, 0.16)"
                      stroke="#10b981"
                      strokeWidth="0.7"
                    />
                    {liveCorners.map((c, idx) => (
                      <circle key={idx} cx={c.x * 100} cy={c.y * 100} r="1.4" fill="#10b981" stroke="#ffffff" strokeWidth="0.4" />
                    ))}
                  </svg>
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-8 sm:p-14">
                    <div className="h-full w-full max-w-md rounded-xl border-2 border-dashed border-blue-400/80 bg-blue-500/5 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                  </div>
                )}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/80 px-3.5 py-1 text-xs font-medium text-white backdrop-blur">
                  {capturing
                    ? 'Đang tự động canh đều 4 góc A4 & làm phẳng...'
                    : liveCorners
                    ? steadyFrames > 0
                      ? 'Giữ yên máy — sắp tự chụp & căn phẳng 4 góc...'
                      : 'Đã nhận diện đủ 4 góc giấy — sẵn sàng chụp'
                    : 'Đưa tài liệu vào khung để tự động dò 4 góc'}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="border-t border-slate-800 bg-slate-900 px-4 py-4">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div className="flex items-center gap-1 rounded-full bg-slate-800 p-1 text-xs">
            <button
              onClick={() => setCaptureMode('single')}
              className={`rounded-full px-3 py-1.5 font-medium ${
                captureMode === 'single' ? 'bg-blue-600 text-white' : 'text-slate-300'
              }`}
            >
              Đơn
            </button>
            <button
              onClick={() => setCaptureMode('batch')}
              className={`rounded-full px-3 py-1.5 font-medium ${
                captureMode === 'batch' ? 'bg-blue-600 text-white' : 'text-slate-300'
              }`}
            >
              Hàng loạt
            </button>
          </div>
          <button
            onClick={handleCapture}
            className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-blue-600 shadow-lg transition hover:scale-105 active:scale-95"
            title="Chụp trang"
          >
            <Camera className="h-7 w-7 text-white" />
          </button>
          <div className="min-w-[110px] text-right">
            {captureMode === 'batch' ? (
              <button
                disabled={batchPages.length === 0}
                onClick={() => onCaptureComplete(batchPages)}
                className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                Xong ({batchPages.length} trang)
              </button>
            ) : (
              <span className="text-xs text-slate-400">Chế độ 1 trang</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
