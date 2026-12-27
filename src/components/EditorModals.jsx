import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Download,
  Eraser,
  EyeOff,
  HardDrive,
  Highlighter,
  Move,
  PenTool,
  Settings,
  ShieldCheck,
  Stamp,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { FILTERS } from '../constants.js';
import { composeIdCardA4, loadImage } from '../utils/imageProcessing.js';

export function SignatureModal({
  currentSignature,
  savedSignatures = [],
  onSaveSignature,
  onDeleteSavedSignature,
  onCancel,
  onApply,
  onRemove,
}) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [color, setColor] = useState('#1d4ed8');
  const [lineWidth, setLineWidth] = useState(3.2);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [posX, setPosX] = useState(currentSignature?.x ?? 0.72);
  const [posY, setPosY] = useState(currentSignature?.y ?? 0.84);
  const [scale, setScale] = useState(currentSignature?.scale ?? 0.26);
  const [selectedSaved, setSelectedSaved] = useState('');

  const getPt = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((cx - rect.left) / rect.width) * canvasRef.current.width,
      y: ((cy - rect.top) / rect.height) * canvasRef.current.height,
    };
  };

  const startDraw = (e) => {
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const pt = getPt(e);
    drawingRef.current = true;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setHasDrawn(true);
  };

  const moveDraw = (e) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const pt = getPt(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    canvasRef.current.getContext('2d').clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setHasDrawn(false);
  };

  const handleConfirm = () => {
    const dataUrl = hasDrawn ? canvasRef.current.toDataURL('image/png') : selectedSaved || currentSignature?.dataUrl;
    if (dataUrl) {
      if (hasDrawn && onSaveSignature) onSaveSignature(dataUrl);
      onApply({ dataUrl, x: posX, y: posY, scale });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PenTool className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">Ký tên điện tử lên trang</h3>
          </div>
          <button onClick={onCancel} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {savedSignatures.length > 0 && (
          <div className="mb-3">
            <div className="mb-1.5 text-xs font-semibold text-slate-600">
              Chữ ký đã lưu trên thiết bị ({savedSignatures.length}):
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {savedSignatures.map((sig, idx) => (
                <div
                  key={idx}
                  className={`relative shrink-0 rounded-xl border p-1.5 transition ${
                    selectedSaved === sig ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-slate-50 hover:border-blue-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSaved(sig);
                      setHasDrawn(false);
                    }}
                    className="block h-10 w-24"
                  >
                    <img src={sig} alt={`Chữ ký ${idx + 1}`} className="h-full w-full object-contain" />
                  </button>
                  {onDeleteSavedSignature && (
                    <button
                      type="button"
                      onClick={() => onDeleteSavedSignature(idx)}
                      className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-white hover:bg-rose-600"
                      title="Xóa chữ ký đã lưu"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="mb-2 text-xs text-slate-500">
          Vẽ chữ ký mới (sẽ tự động lưu vào kho chữ ký) hoặc chọn chữ ký đã lưu ở trên:
        </p>
        <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50">
          <canvas
            ref={canvasRef}
            width={520}
            height={190}
            onMouseDown={startDraw}
            onMouseMove={moveDraw}
            onMouseUp={endDraw}
            onMouseLeave={endDraw}
            onTouchStart={startDraw}
            onTouchMove={moveDraw}
            onTouchEnd={endDraw}
            className="h-44 w-full cursor-crosshair touch-none bg-transparent"
          />
          {!hasDrawn && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              Ký tên tại đây...
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">Màu mực:</span>
            {[
              { color: '#1d4ed8', label: 'Xanh bút bi' },
              { color: '#0f172a', label: 'Đen' },
              { color: '#dc2626', label: 'Đỏ' },
            ].map((item) => (
              <button
                key={item.color}
                type="button"
                onClick={() => setColor(item.color)}
                className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                  color === item.color ? 'border-slate-900 bg-slate-100' : 'border-slate-200'
                }`}
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                {item.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={clearCanvas} className="text-xs font-semibold text-rose-600 hover:underline">
            Xóa nét vẽ
          </button>
        </div>

        <div className="mt-4 space-y-2.5 rounded-xl bg-slate-50 p-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-600">Vị trí nhanh:</span>
            <button
              type="button"
              onClick={() => {
                setPosX(0.74);
                setPosY(0.84);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 hover:bg-slate-100"
            >
              Góc phải dưới
            </button>
            <button
              type="button"
              onClick={() => {
                setPosX(0.5);
                setPosY(0.84);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 hover:bg-slate-100"
            >
              Giữa dưới
            </button>
            <button
              type="button"
              onClick={() => {
                setPosX(0.26);
                setPosY(0.84);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 hover:bg-slate-100"
            >
              Góc trái dưới
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <label>
              Ngang ({Math.round(posX * 100)}%)
              <input
                type="range"
                min="0.15"
                max="0.85"
                step="0.01"
                value={posX}
                onChange={(e) => setPosX(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </label>
            <label>
              Dọc ({Math.round(posY * 100)}%)
              <input
                type="range"
                min="0.15"
                max="0.92"
                step="0.01"
                value={posY}
                onChange={(e) => setPosY(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </label>
            <label>
              Cỡ chữ ký ({Math.round(scale * 100)}%)
              <input
                type="range"
                min="0.14"
                max="0.45"
                step="0.01"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </label>
          </div>
          <label className="block text-xs">
            Độ dày nét bút ({lineWidth}px)
            <input
              type="range"
              min="1.5"
              max="6"
              step="0.5"
              value={lineWidth}
              onChange={(e) => setLineWidth(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </label>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div>
            {currentSignature && (
              <button
                type="button"
                onClick={onRemove}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
              >
                Gỡ chữ ký
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onCancel} className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
              Hủy
            </button>
            <button
              type="button"
              disabled={!hasDrawn && !selectedSaved && !currentSignature}
              onClick={handleConfirm}
              className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-40"
            >
              Chèn chữ ký
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WatermarkModal({ currentWatermark, onCancel, onApplyPage, onApplyAll, onRemove }) {
  const [text, setText] = useState(currentWatermark?.text || 'CHỈ DÙNG ĐỂ ĐỐI CHIẾU');
  const [opacity, setOpacity] = useState(currentWatermark?.opacity ?? 0.22);
  const [color, setColor] = useState(currentWatermark?.color || '#dc2626');
  const [tiled, setTiled] = useState(currentWatermark?.tiled ?? true);

  const presets = ['CHỈ DÙNG ĐỂ ĐỐI CHIẾU', 'BẢN SAO NỘI BỘ', 'TÀI LIỆU BẢO MẬT', 'ĐÃ KIỂM DUYỆT'];
  const payload = { text: text.trim(), opacity, color, tiled };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">Đóng dấu mờ bảo mật (Watermark)</h3>
          </div>
          <button onClick={onCancel} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Nội dung dấu mờ</label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Nhập dòng chữ bảo mật..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setText(p)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-400"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Độ đậm ({Math.round(opacity * 100)}%)</label>
              <input
                type="range"
                min="0.08"
                max="0.6"
                step="0.02"
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Màu chữ</label>
              <div className="flex gap-2">
                {['#dc2626', '#2563eb', '#334155'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-7 w-7 rounded-full border-2 ${color === c ? 'scale-110 border-slate-900' : 'border-white'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={tiled} onChange={(e) => setTiled(e.target.checked)} className="rounded accent-blue-600" />
            Lặp chéo phủ toàn trang (chống cắt ghép)
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          {currentWatermark ? (
            <button
              type="button"
              onClick={onRemove}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
            >
              Gỡ dấu mờ
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!payload.text}
              onClick={() => onApplyAll(payload)}
              className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
            >
              Tất cả trang
            </button>
            <button
              type="button"
              disabled={!payload.text}
              onClick={() => onApplyPage(payload)}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-40"
            >
              Áp dụng trang này
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function IdCardModal({ onClose, onCreatePage }) {
  const [frontUrl, setFrontUrl] = useState('');
  const [backUrl, setBackUrl] = useState('');
  const [watermarkText, setWatermarkText] = useState('CHỈ DÙNG ĐỂ ĐỐI CHIẾU HỒ SƠ');
  const [previewUrl, setPreviewUrl] = useState('');

  const createSampleSide = (side) => {
    const cv = document.createElement('canvas');
    cv.width = 640;
    cv.height = 404;
    const ctx = cv.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 640, 404);
    bg.addColorStop(0, '#e0f2fe');
    bg.addColorStop(1, '#f0fdf4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 404);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 624, 388);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      side === 'front' ? 'CĂN CƯỚC CÔNG DÂN (MẶT TRƯỚC - MẪU)' : 'CĂN CƯỚC CÔNG DÂN (MẶT SAU - MẪU)',
      320,
      54
    );
    ctx.font = '16px sans-serif';
    if (side === 'front') {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(42, 100, 145, 195);
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'left';
      ctx.fillText('Số / No: 079200XXXXXX', 215, 130);
      ctx.fillText('Họ và tên: NGUYỄN VĂN MẪU', 215, 175);
      ctx.fillText('Ngày sinh: 01/01/1995', 215, 220);
      ctx.fillText('Quê quán: TP. Hồ Chí Minh', 215, 265);
    } else {
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'left';
      ctx.fillText('Đặc điểm nhận dạng: ......................', 48, 120);
      ctx.fillText('Ngày cấp: 01/06/2024', 48, 165);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(48, 220, 544, 110);
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('IDVNM079200XXXXXX<<<<<<<<<<<<<', 64, 270);
      ctx.fillText('9501015M3501012VNM<<<<<<<<<<<8', 64, 305);
    }
    return cv.toDataURL('image/jpeg', 0.92);
  };

  const handleFile = (setter) => (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setter(r.result);
    r.readAsDataURL(f);
  };

  useEffect(() => {
    let cancelled = false;
    async function compose() {
      if (!frontUrl && !backUrl) {
        setPreviewUrl('');
        return;
      }
      const dataUrl = await composeIdCardA4(frontUrl, backUrl, watermarkText);
      if (!cancelled) setPreviewUrl(dataUrl);
    }
    compose();
    return () => {
      cancelled = true;
    };
  }, [frontUrl, backUrl, watermarkText]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">Ghép CCCD / Thẻ 2 mặt vào 1 trang A4</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Mặt trước</label>
              <label className="flex h-28 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-blue-400">
                {frontUrl ? (
                  <img src={frontUrl} alt="Mặt trước" className="h-full w-full object-contain" />
                ) : (
                  <span className="text-xs font-medium text-slate-500">+ Chọn ảnh mặt trước</span>
                )}
                <input type="file" accept="image/*" onChange={handleFile(setFrontUrl)} className="hidden" />
              </label>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Mặt sau</label>
              <label className="flex h-28 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-blue-400">
                {backUrl ? (
                  <img src={backUrl} alt="Mặt sau" className="h-full w-full object-contain" />
                ) : (
                  <span className="text-xs font-medium text-slate-500">+ Chọn ảnh mặt sau</span>
                )}
                <input type="file" accept="image/*" onChange={handleFile(setBackUrl)} className="hidden" />
              </label>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Dòng chữ đóng dấu mờ bảo vệ (tùy chọn)</label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                placeholder="Để trống nếu không cần đóng dấu mờ"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setFrontUrl(createSampleSide('front'));
                setBackUrl(createSampleSide('back'));
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Dùng ảnh CCCD mẫu để thử nhanh
            </button>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-3">
            {previewUrl ? (
              <img src={previewUrl} alt="Bản ghép A4" className="max-h-72 rounded bg-white object-contain shadow" />
            ) : (
              <div className="text-center text-xs text-slate-500">
                Bản xem trước khổ giấy A4 sẽ hiển thị tại đây sau khi bạn chọn ảnh 2 mặt.
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
          <button onClick={onClose} className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
            Hủy
          </button>
          <button
            disabled={!previewUrl}
            onClick={() => onCreatePage(previewUrl)}
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-40"
          >
            Tạo trang A4 & Mở chỉnh sửa
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({
  appConfig,
  setAppConfig,
  docCount,
  pageCount,
  storageInfo,
  canInstallPwa,
  onInstallPwa,
  onOpenPrivacy,
  onClose,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">Cài đặt quét & Hệ thống</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Bộ lọc mặc định cho trang mới (Look of new pages)
            </label>
            <select
              value={appConfig.defaultFilter || 'auto'}
              onChange={(e) => setAppConfig((prev) => ({ ...prev, defaultFilter: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              {FILTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} — {f.desc}
                </option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <input
              type="checkbox"
              checked={appConfig.autoCrop !== false}
              onChange={(e) => setAppConfig((prev) => ({ ...prev, autoCrop: e.target.checked }))}
              className="mt-0.5 h-4 w-4 rounded accent-blue-600"
            />
            <div>
              <div className="text-sm font-semibold text-slate-900">Tự động cắt ảnh & căn thẳng mép giấy</div>
              <div className="text-xs text-slate-500">
                Tự động tìm rìa trang và căn thẳng ngay khi bạn thêm ảnh hoặc nhập PDF mới.
              </div>
            </div>
          </label>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Ngôn ngữ văn bản nhận dạng (OCR)</label>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
              {[
                { id: 'both', label: 'Việt – Anh' },
                { id: 'vie', label: 'Tiếng Việt' },
                { id: 'eng', label: 'English' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAppConfig((prev) => ({ ...prev, ocrLang: item.id }))}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    (appConfig.ocrLang || 'both') === item.id ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-800">
              <HardDrive className="h-4 w-4 text-blue-600" />
              Lưu trữ IndexedDB dung lượng lớn trên thiết bị
            </div>
            <div>
              <strong>{docCount}</strong> bản quét với <strong>{pageCount}</strong> trang · {storageInfo}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={onInstallPwa}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
            >
              <Download className="h-4 w-4" />
              {canInstallPwa ? 'Cài đặt như ứng dụng (Install as an app)' : 'Cài đặt ra màn hình chính (PWA)'}
            </button>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Quyền riêng tư và điều khoản · Privacy and terms
            </button>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 px-5 py-3">
          <button onClick={onClose} className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500">
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}

export function PrivacyModal({ brandName, onClose }) {
  const [lang, setLang] = useState('vi');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">
              {lang === 'vi' ? 'Quyền riêng tư và điều khoản' : 'Privacy and terms'}
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setLang('vi')}
              className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                lang === 'vi' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Tiếng Việt
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                lang === 'en' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              English
            </button>
            <button onClick={onClose} className="ml-1 rounded-lg p-1 text-slate-500 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {lang === 'vi' ? (
          <div className="space-y-2.5 text-sm leading-relaxed text-slate-600">
            <p>
              <strong>{brandName}</strong> hoạt động hoàn toàn trên trình duyệt của bạn và{' '}
              <strong>không thu thập dữ liệu cá nhân</strong>.
            </p>
            <p>
              Toàn bộ <strong>ảnh gốc</strong>, <strong>tệp PDF nhập vào</strong>, <strong>bản scan đã chỉnh sửa</strong>,{' '}
              <strong>văn bản nhận dạng (OCR)</strong> và <strong>chữ ký đã lưu</strong> chỉ được xử lý và lưu cục bộ trong{' '}
              <strong>IndexedDB</strong> ngay trên thiết bị của bạn, không tải lên máy chủ bên ngoài.
            </p>
            <p className="text-xs text-slate-500">
              Lưu ý: Xóa dữ liệu duyệt web của trình duyệt sẽ xóa các bản scan và chữ ký lưu cục bộ. Hãy xuất và lưu tệp
              PDF/Word quan trọng về máy của bạn.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 text-sm leading-relaxed text-slate-600">
            <p>
              <strong>{brandName}</strong> runs directly in your browser and <strong>does not collect personal data</strong>.
            </p>
            <p>
              All <strong>pictures</strong>, <strong>imported PDFs</strong>, <strong>scans</strong>,{' '}
              <strong>recognized OCR text</strong>, and <strong>saved signatures</strong> are processed and stored locally in{' '}
              <strong>IndexedDB</strong> on your device without being uploaded to external servers.
            </p>
            <p className="text-xs text-slate-500">
              Note: Clearing browser site data will remove locally stored scans and saved signatures. Export important PDF or
              Word files to your device for permanent archiving.
            </p>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {lang === 'vi' ? 'Đã hiểu' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AnnotateModal({ page, initialTool = 'pen', onCancel, onApply }) {
  const canvasRef = useRef(null);
  const existingImgRef = useRef(null);
  const bgSampleCanvasRef = useRef(null);
  const activeStrokeRef = useRef(null);
  const dragIdxRef = useRef(null);
  const dragOffsetRef = useRef({ dx: 0, dy: 0 });

  const [tool, setTool] = useState(initialTool);
  const [penColor, setPenColor] = useState('#dc2626');
  const [hiColor, setHiColor] = useState('#facc15');
  const [redactColor, setRedactColor] = useState('#0f172a');
  const [strokeSize, setStrokeSize] = useState(4);
  const [cleanSize, setCleanSize] = useState(34);
  const [textInput, setTextInput] = useState('Ghi chú quan trọng');
  const [textSize, setTextSize] = useState(26);
  const [stampLabel, setStampLabel] = useState('ĐÃ DUYỆT');
  const [items, setItems] = useState([]);
  const [dim, setDim] = useState({ w: 840, h: 1188 });

  const samplePaperBgColor = (pt) => {
    const sampleCv = bgSampleCanvasRef.current;
    if (!sampleCv) return '#ffffff';
    const ctx = sampleCv.getContext('2d', { willReadFrequently: true });
    const sx = Math.min(sampleCv.width - 1, Math.max(0, Math.round(pt.x)));
    const sy = Math.min(sampleCv.height - 1, Math.max(0, Math.round(pt.y)));
    const rOuter = 44;
    const x0 = Math.max(0, sx - rOuter);
    const y0 = Math.max(0, sy - rOuter);
    const sw = Math.min(sampleCv.width - x0, rOuter * 2);
    const sh = Math.min(sampleCv.height - y0, rOuter * 2);
    if (sw < 4 || sh < 4) return '#ffffff';
    const data = ctx.getImageData(x0, y0, sw, sh).data;
    const pixels = [];
    for (let i = 0; i < data.length; i += 16) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      pixels.push({ r, g, b, lum: 0.299 * r + 0.587 * g + 0.114 * b });
    }
    if (!pixels.length) return '#ffffff';
    pixels.sort((a, b) => a.lum - b.lum);
    // Pick upper 80-95% brightness median as surrounding clean paper tone
    const start = Math.floor(pixels.length * 0.78);
    const end = Math.max(start + 1, Math.floor(pixels.length * 0.95));
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (let i = start; i < end; i++) {
      sr += pixels[i].r;
      sg += pixels[i].g;
      sb += pixels[i].b;
      cnt++;
    }
    const rr = Math.round(sr / Math.max(1, cnt));
    const gg = Math.round(sg / Math.max(1, cnt));
    const bb = Math.round(sb / Math.max(1, cnt));
    return `rgb(${rr}, ${gg}, ${bb})`;
  };

  const STAMPS = [
    { label: 'ĐÃ DUYỆT', color: '#dc2626' },
    { label: 'HOÀN THÀNH', color: '#059669' },
    { label: 'CẦN SỬA', color: '#d97706' },
    { label: 'ĐẠT', color: '#2563eb' },
    { label: 'BẢO MẬT', color: '#7c3aed' },
    { label: 'BẢN SAO', color: '#334155' },
  ];

  useEffect(() => {
    let active = true;
    loadImage(page.processedUrl || page.originalUrl)
      .then((img) => {
        if (!active) return;
        const s = Math.min(1, 1100 / Math.max(img.naturalWidth || 840, img.naturalHeight || 1188));
        const w = Math.max(300, Math.round((img.naturalWidth || 840) * s));
        const h = Math.max(300, Math.round((img.naturalHeight || 1188) * s));
        setDim({ w, h });
        const sampleCv = document.createElement('canvas');
        sampleCv.width = w;
        sampleCv.height = h;
        sampleCv.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, w, h);
        bgSampleCanvasRef.current = sampleCv;
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [page.processedUrl, page.originalUrl]);

  const redraw = useCallback(
    async (list, liveItem = null) => {
      const cv = canvasRef.current;
      if (!cv) return;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (page.annotationUrl && !existingImgRef.current) {
        try {
          existingImgRef.current = await loadImage(page.annotationUrl);
        } catch {
          existingImgRef.current = null;
        }
      }
      if (existingImgRef.current && list !== 'CLEAR_ALL') {
        ctx.drawImage(existingImgRef.current, 0, 0, cv.width, cv.height);
      }
      const all = Array.isArray(list) ? (liveItem ? [...list, liveItem] : list) : [];
      all.forEach((it) => {
        ctx.save();
        if (it.type === 'pen' || it.type === 'highlight' || it.type === 'clean') {
          ctx.strokeStyle = it.color;
          ctx.lineWidth = it.size;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.globalAlpha = it.type === 'highlight' ? 0.36 : 1;
          if (it.type === 'clean') {
            ctx.shadowColor = it.color;
            ctx.shadowBlur = Math.max(4, it.size * 0.28);
          }
          ctx.beginPath();
          it.points.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
        } else if (it.type === 'redact') {
          ctx.fillStyle = it.color;
          ctx.fillRect(it.x, it.y, it.w, it.h);
          if (it.color === '#ffffff') {
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1;
            ctx.strokeRect(it.x, it.y, it.w, it.h);
          }
        } else if (it.type === 'text') {
          ctx.font = `bold ${it.size}px sans-serif`;
          ctx.fillStyle = it.color;
          ctx.textBaseline = 'top';
          ctx.fillText(it.text, it.x, it.y);
        } else if (it.type === 'stamp') {
          ctx.translate(it.x, it.y);
          ctx.rotate(-0.16);
          ctx.font = 'bold 26px sans-serif';
          const bw = ctx.measureText(it.text).width + 28;
          const bh = 44;
          ctx.fillStyle = 'rgba(255,255,255,0.86)';
          ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
          ctx.strokeStyle = it.color;
          ctx.lineWidth = 3.5;
          ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
          ctx.fillStyle = it.color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(it.text, 0, 1);
        }
        ctx.restore();
      });
    },
    [page.annotationUrl]
  );

  useEffect(() => {
    redraw(items);
  }, [items, dim, redraw]);

  const getPt = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((cx - rect.left) / rect.width) * canvasRef.current.width,
      y: ((cy - rect.top) / rect.height) * canvasRef.current.height,
    };
  };

  const handleDown = (e) => {
    e.preventDefault();
    const pt = getPt(e);
    if (tool === 'move') {
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.type === 'text' && Math.abs(pt.x - it.x) < 180 && Math.abs(pt.y - it.y) < 48) {
          dragIdxRef.current = i;
          dragOffsetRef.current = { dx: pt.x - it.x, dy: pt.y - it.y };
          return;
        }
        if (it.type === 'stamp' && Math.hypot(pt.x - it.x, pt.y - it.y) < 95) {
          dragIdxRef.current = i;
          dragOffsetRef.current = { dx: pt.x - it.x, dy: pt.y - it.y };
          return;
        }
        if (it.type === 'redact') {
          const rx = Math.min(it.x, it.x + it.w);
          const ry = Math.min(it.y, it.y + it.h);
          const rw = Math.abs(it.w);
          const rh = Math.abs(it.h);
          if (pt.x >= rx && pt.x <= rx + rw && pt.y >= ry && pt.y <= ry + rh) {
            dragIdxRef.current = i;
            dragOffsetRef.current = { dx: pt.x - it.x, dy: pt.y - it.y };
            return;
          }
        }
      }
      return;
    }
    if (tool === 'text') {
      if (!textInput.trim()) return;
      setItems((prev) => [...prev, { type: 'text', x: pt.x, y: pt.y, text: textInput.trim(), color: penColor, size: textSize }]);
      return;
    }
    if (tool === 'stamp') {
      const st = STAMPS.find((s) => s.label === stampLabel) || STAMPS[0];
      setItems((prev) => [...prev, { type: 'stamp', x: pt.x, y: pt.y, text: st.label, color: st.color }]);
      return;
    }
    if (tool === 'redact') {
      activeStrokeRef.current = { type: 'redact', x: pt.x, y: pt.y, w: 0, h: 0, color: redactColor };
      return;
    }
    if (tool === 'clean') {
      const bgTone = samplePaperBgColor(pt);
      activeStrokeRef.current = {
        type: 'clean',
        color: bgTone,
        size: cleanSize,
        points: [pt],
      };
      return;
    }
    activeStrokeRef.current = {
      type: tool,
      color: tool === 'highlight' ? hiColor : penColor,
      size: tool === 'highlight' ? Math.max(18, strokeSize * 4.5) : strokeSize,
      points: [pt],
    };
  };

  const handleMove = (e) => {
    if (dragIdxRef.current !== null) {
      e.preventDefault();
      const pt = getPt(e);
      const idx = dragIdxRef.current;
      const { dx, dy } = dragOffsetRef.current;
      setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, x: pt.x - dx, y: pt.y - dy } : it)));
      return;
    }
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getPt(e);
    if (activeStrokeRef.current.type === 'redact') {
      activeStrokeRef.current = {
        ...activeStrokeRef.current,
        w: pt.x - activeStrokeRef.current.x,
        h: pt.y - activeStrokeRef.current.y,
      };
    } else {
      activeStrokeRef.current.points.push(pt);
    }
    redraw(items, activeStrokeRef.current);
  };

  const handleUp = () => {
    if (dragIdxRef.current !== null) {
      dragIdxRef.current = null;
      return;
    }
    if (!activeStrokeRef.current) return;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    setItems((prev) => [...prev, finished]);
  };

  const handleClearAll = () => {
    existingImgRef.current = null;
    setItems([]);
    const cv = canvasRef.current;
    if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
  };

  const handleSave = () => {
    const cv = canvasRef.current;
    if (cv) {
      if (items.length === 0 && !existingImgRef.current) onApply(null);
      else onApply(cv.toDataURL('image/png'));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'pen', label: 'Bút vẽ', icon: PenTool },
            { id: 'highlight', label: 'Tô sáng', icon: Highlighter },
            { id: 'clean', label: 'Xóa vết bẩn', icon: Eraser },
            { id: 'text', label: 'Gõ chữ', icon: Type },
            { id: 'stamp', label: 'Con dấu', icon: Stamp },
            { id: 'redact', label: 'Che mờ', icon: EyeOff },
            { id: 'move', label: 'Di chuyển', icon: Move },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tool === item.id ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => setItems((prev) => prev.slice(0, -1))}
            className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Hoàn tác
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-rose-400 hover:bg-slate-700"
          >
            Xóa hết
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Lưu chú thích
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 border-b border-slate-800 bg-slate-900/80 px-4 py-2 text-xs">
        {tool === 'pen' && (
          <>
            <div className="flex items-center gap-1.5">
              <span>Màu bút:</span>
              {['#0f172a', '#dc2626', '#2563eb', '#16a34a', '#ffffff'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPenColor(c)}
                  className={`h-5 w-5 rounded-full border-2 ${penColor === c ? 'scale-110 border-white' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <label className="flex items-center gap-2">
              Nét ({strokeSize}px)
              <input
                type="range"
                min="2"
                max="14"
                value={strokeSize}
                onChange={(e) => setStrokeSize(Number(e.target.value))}
                className="w-24 accent-blue-500"
              />
            </label>
          </>
        )}
        {tool === 'highlight' && (
          <div className="flex items-center gap-2">
            <span>Màu dạ quang:</span>
            {[
              { c: '#facc15', n: 'Vàng' },
              { c: '#4ade80', n: 'Xanh lá' },
              { c: '#f472b6', n: 'Hồng' },
              { c: '#38bdf8', n: 'Xanh dương' },
            ].map((item) => (
              <button
                key={item.c}
                type="button"
                onClick={() => setHiColor(item.c)}
                className={`rounded-full px-2.5 py-0.5 font-medium text-slate-900 ${
                  hiColor === item.c ? 'ring-2 ring-white' : 'opacity-75'
                }`}
                style={{ backgroundColor: item.c }}
              >
                {item.n}
              </button>
            ))}
          </div>
        )}
        {tool === 'text' && (
          <>
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Nhập chữ rồi chạm lên trang..."
              className="w-52 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-white outline-none focus:border-blue-500"
            />
            <label className="flex items-center gap-1.5">
              Cỡ chữ ({textSize})
              <input
                type="range"
                min="14"
                max="52"
                value={textSize}
                onChange={(e) => setTextSize(Number(e.target.value))}
                className="w-20 accent-blue-500"
              />
            </label>
            <div className="flex items-center gap-1">
              {['#dc2626', '#2563eb', '#0f172a'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPenColor(c)}
                  className={`h-5 w-5 rounded-full border-2 ${penColor === c ? 'border-white' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <span className="text-slate-400">→ Chạm vị trí trên trang để dán chữ</span>
          </>
        )}
        {tool === 'stamp' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span>Chọn con dấu:</span>
            {STAMPS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setStampLabel(s.label)}
                className={`rounded-lg border px-2.5 py-1 font-bold ${
                  stampLabel === s.label ? 'border-white bg-slate-700 text-white' : 'border-slate-700 bg-slate-800 text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
            <span className="text-slate-400">→ Chạm lên trang để đóng dấu</span>
          </div>
        )}
        {tool === 'move' && (
          <div className="text-slate-300">
            Chạm và kéo các dòng chữ, con dấu hoặc khung che đen đã thêm để đổi vị trí trên trang.
          </div>
        )}
        {tool === 'clean' && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
              Cỡ cọ xóa ngón tay / vết bẩn ({cleanSize}px)
              <input
                type="range"
                min="14"
                max="80"
                value={cleanSize}
                onChange={(e) => setCleanSize(Number(e.target.value))}
                className="w-28 accent-emerald-500"
              />
            </label>
            <span className="text-slate-400">
              → Quét lên ngón tay giữ sách hoặc vết bẩn — cọ tự lấy màu nền giấy xung quanh để phủ hòa trộn tự nhiên.
            </span>
          </div>
        )}
        {tool === 'redact' && (
          <div className="flex items-center gap-2">
            <span>Kiểu che thông tin nhạy cảm:</span>
            <button
              type="button"
              onClick={() => setRedactColor('#0f172a')}
              className={`rounded-lg px-3 py-1 font-semibold ${
                redactColor === '#0f172a' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Bôi đen bảo mật
            </button>
            <button
              type="button"
              onClick={() => setRedactColor('#ffffff')}
              className={`rounded-lg px-3 py-1 font-semibold ${
                redactColor === '#ffffff' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Xóa trắng (bút xóa)
            </button>
            <span className="text-slate-400">→ Kéo khung chữ nhật che vùng cần ẩn</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 items-center justify-center overflow-auto p-4">
        <div className="relative inline-block shadow-2xl">
          <img
            src={page.processedUrl || page.originalUrl}
            alt="Trang chú thích"
            draggable={false}
            className="block max-h-[74vh] max-w-full select-none rounded bg-white"
          />
          <canvas
            ref={canvasRef}
            width={dim.w}
            height={dim.h}
            onMouseDown={handleDown}
            onMouseMove={handleMove}
            onMouseUp={handleUp}
            onMouseLeave={handleUp}
            onTouchStart={handleDown}
            onTouchMove={handleMove}
            onTouchEnd={handleUp}
            className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
          />
        </div>
      </div>
    </div>
  );
}

export function PresentationModal({ doc, initialPageIdx = 0, onClose }) {
  const [pageIdx, setPageIdx] = useState(initialPageIdx);
  const [mode, setMode] = useState('pen');
  const [color, setColor] = useState('#ef4444');
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const currentPage = doc.pages[pageIdx] || doc.pages[0];

  const clearStrokes = useCallback(() => {
    const cv = canvasRef.current;
    if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
  }, []);

  useEffect(() => {
    clearStrokes();
  }, [pageIdx, clearStrokes]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === ' ') setPageIdx((i) => Math.min(doc.pages.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setPageIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc.pages.length, onClose]);

  const getPt = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((cx - rect.left) / rect.width) * canvasRef.current.width,
      y: ((cy - rect.top) / rect.height) * canvasRef.current.height,
    };
  };

  const handleDown = (e) => {
    if (mode === 'none') return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const pt = getPt(e);
    drawingRef.current = true;
    ctx.strokeStyle = mode === 'highlight' ? '#facc15' : color;
    ctx.lineWidth = mode === 'highlight' ? 22 : 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = mode === 'highlight' ? 0.35 : 0.95;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handleMove = (e) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const pt = getPt(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleUp = () => {
    drawingRef.current = false;
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-6">
        <div className="relative inline-block">
          <img
            src={currentPage.processedUrl || currentPage.originalUrl}
            alt={`Trình chiếu trang ${pageIdx + 1}`}
            draggable={false}
            className="block max-h-[82vh] max-w-[94vw] select-none rounded bg-white shadow-2xl"
          />
          <canvas
            ref={canvasRef}
            width={1000}
            height={1414}
            onMouseDown={handleDown}
            onMouseMove={handleMove}
            onMouseUp={handleUp}
            onMouseLeave={handleUp}
            onTouchStart={handleDown}
            onTouchMove={handleMove}
            onTouchEnd={handleUp}
            className={`absolute inset-0 h-full w-full touch-none ${
              mode === 'none' ? 'pointer-events-none' : 'cursor-crosshair'
            }`}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/95 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            disabled={pageIdx === 0}
            onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 disabled:opacity-40"
          >
            ← Trang trước
          </button>
          <span className="text-xs font-semibold text-slate-300">
            Trang {pageIdx + 1} / {doc.pages.length}
          </span>
          <button
            disabled={pageIdx === doc.pages.length - 1}
            onClick={() => setPageIdx((i) => Math.min(doc.pages.length - 1, i + 1))}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 disabled:opacity-40"
          >
            Trang sau →
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setMode(mode === 'pen' ? 'none' : 'pen')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
              mode === 'pen' ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            Bút giảng
          </button>
          <button
            onClick={() => setMode(mode === 'highlight' ? 'none' : 'highlight')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
              mode === 'highlight' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Highlighter className="h-3.5 w-3.5" />
            Tô sáng
          </button>
          {['#ef4444', '#3b82f6', '#22c55e'].map((c) => (
            <button
              key={c}
              onClick={() => {
                setColor(c);
                setMode('pen');
              }}
              className={`h-5 w-5 rounded-full border-2 ${
                color === c && mode === 'pen' ? 'scale-110 border-white' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
          <button onClick={clearStrokes} className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700">
            Xóa nét
          </button>
          <button
            onClick={() => {
              if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(() => {});
              } else if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
              }
            }}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
          >
            Toàn màn hình
          </button>
          <button
            onClick={() => {
              if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
              }
              onClose();
            }}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
          >
            Thoát (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
