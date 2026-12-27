import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import { detectDocumentCorners, loadImage } from '../utils/imageProcessing.js';

export default function CropModal({ page, onCancel, onApply }) {
  const [corners, setCorners] = useState(
    page.corners || [
      { x: 0.05, y: 0.05 },
      { x: 0.95, y: 0.05 },
      { x: 0.95, y: 0.95 },
      { x: 0.05, y: 0.95 },
    ]
  );
  const [docType, setDocType] = useState(page.docType || 'page');
  const [activeCorner, setActiveCorner] = useState(null);
  const [activeEdge, setActiveEdge] = useState(null);
  const [loupeFocus, setLoupeFocus] = useState(null);

  const edgeDragStart = useRef(null);
  const containerRef = useRef(null);
  const loupeCanvasRef = useRef(null);
  const sourceImgRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    loadImage(page.originalUrl)
      .then((img) => {
        if (mounted) sourceImgRef.current = img;
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [page.originalUrl]);

  // Draw real zoomed-in magnifier loupe around active point
  useEffect(() => {
    if (!loupeFocus || !loupeCanvasRef.current || !sourceImgRef.current) return;
    const canvas = loupeCanvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = sourceImgRef.current;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const size = canvas.width;
    const zoom = 2.8;
    const sampleRadiusX = iw / (zoom * 5.2);
    const sampleRadiusY = ih / (zoom * 5.2);
    const sampleR = Math.max(24, Math.min(sampleRadiusX, sampleRadiusY));

    const cx = loupeFocus.x * iw;
    const cy = loupeFocus.y * ih;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);

    const sx = cx - sampleR;
    const sy = cy - sampleR;
    const sw = sampleR * 2;
    const sh = sampleR * 2;

    // Map source crop onto loupe canvas even near image borders
    const clipSx = Math.max(0, sx);
    const clipSy = Math.max(0, sy);
    const clipEx = Math.min(iw, sx + sw);
    const clipEy = Math.min(ih, sy + sh);
    if (clipEx > clipSx && clipEy > clipSy) {
      const dx = ((clipSx - sx) / sw) * size;
      const dy = ((clipSy - sy) / sh) * size;
      const dw = ((clipEx - clipSx) / sw) * size;
      const dh = ((clipEy - clipSy) / sh) * size;
      ctx.drawImage(img, clipSx, clipSy, clipEx - clipSx, clipEy - clipSy, dx, dy, dw, dh);
    }

    // Draw crop polygon guide lines inside loupe
    ctx.save();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    corners.forEach((pt, idx) => {
      const lx = ((pt.x * iw - sx) / sw) * size;
      const ly = ((pt.y * ih - sy) / sh) * size;
      if (idx === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Precision crosshair reticle
    const mid = size / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mid - 14, mid);
    ctx.lineTo(mid + 14, mid);
    ctx.moveTo(mid, mid - 14);
    ctx.lineTo(mid, mid + 14);
    ctx.stroke();

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mid - 14, mid);
    ctx.lineTo(mid + 14, mid);
    ctx.moveTo(mid, mid - 14);
    ctx.lineTo(mid, mid + 14);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(mid, mid, 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#10b981';
    ctx.stroke();
  }, [loupeFocus, corners]);

  const updateCornerAt = useCallback((clientX, clientY, idx) => {
    if (!containerRef.current || idx === null) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    setCorners((prev) => prev.map((pt, i) => (i === idx ? { x: nx, y: ny } : pt)));
    setLoupeFocus({ x: nx, y: ny, label: `Góc #${idx + 1}` });
  }, []);

  useEffect(() => {
    if (activeCorner === null && activeEdge === null) return;

    const onMove = (ev) => {
      if (ev.cancelable && ev.touches) ev.preventDefault();
      const pt = ev.touches ? ev.touches[0] : ev;
      if (activeCorner !== null) {
        updateCornerAt(pt.clientX, pt.clientY, activeCorner);
      } else if (activeEdge !== null && containerRef.current && edgeDragStart.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const dx = (pt.clientX - edgeDragStart.current.x) / rect.width;
        const dy = (pt.clientY - edgeDragStart.current.y) / rect.height;
        const base = edgeDragStart.current.corners;
        const pairs = [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
        ];
        const [a, b] = pairs[activeEdge];
        const updated = base.map((c, i) =>
          i === a || i === b
            ? {
                x: Math.min(1, Math.max(0, c.x + dx)),
                y: Math.min(1, Math.max(0, c.y + dy)),
              }
            : c
        );
        setCorners(updated);
        setLoupeFocus({
          x: (updated[a].x + updated[b].x) / 2,
          y: (updated[a].y + updated[b].y) / 2,
          label: `Cạnh #${activeEdge + 1}`,
        });
      }
    };

    const onEnd = () => {
      setActiveCorner(null);
      setActiveEdge(null);
      setLoupeFocus(null);
      edgeDragStart.current = null;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [activeCorner, activeEdge, updateCornerAt]);

  const handleFullImage = () => {
    setCorners([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ]);
  };

  const handleAutoDetect = async () => {
    const res = await detectDocumentCorners(page.originalUrl);
    if (res.detected) {
      setCorners(res.corners);
    } else {
      setCorners([
        { x: 0.04, y: 0.04 },
        { x: 0.96, y: 0.04 },
        { x: 0.96, y: 0.96 },
        { x: 0.04, y: 0.96 },
      ]);
    }
  };

  const polyPoints = corners.map((c) => `${c.x * 100},${c.y * 100}`).join(' ');
  const loupeOnRight = loupeFocus && loupeFocus.x < 0.42 && loupeFocus.y < 0.42;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div>
          <h3 className="text-base font-semibold">Cắt mép giấy (4 góc)</h3>
          <p className="text-xs text-slate-400">
            Kéo từng góc hoặc cạnh đến mép giấy. Kính lúp phóng đại 2.8× giúp đặt tâm chính xác.
          </p>
        </div>
        <button onClick={onCancel} className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8">
        <div ref={containerRef} className="relative max-h-[70vh] max-w-full select-none">
          <img
            src={page.originalUrl}
            alt="Cắt mép giấy"
            draggable={false}
            className="max-h-[70vh] max-w-full rounded shadow-2xl"
          />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
            <polygon points={polyPoints} fill="rgba(37, 99, 235, 0.16)" stroke="#3b82f6" strokeWidth="0.7" />
          </svg>

          {[
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 0],
          ].map(([a, b], idx) => {
            const mx = ((corners[a].x + corners[b].x) / 2) * 100;
            const my = ((corners[a].y + corners[b].y) / 2) * 100;
            const isHoriz = idx === 0 || idx === 2;
            return (
              <button
                key={`edge_${idx}`}
                type="button"
                onMouseDown={(e) => {
                  edgeDragStart.current = { x: e.clientX, y: e.clientY, corners };
                  setActiveEdge(idx);
                  setLoupeFocus({ x: mx / 100, y: my / 100, label: `Cạnh #${idx + 1}` });
                }}
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  edgeDragStart.current = { x: t.clientX, y: t.clientY, corners };
                  setActiveEdge(idx);
                  setLoupeFocus({ x: mx / 100, y: my / 100, label: `Cạnh #${idx + 1}` });
                }}
                style={{ left: `${mx}%`, top: `${my}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md transition ${
                  isHoriz ? 'h-3 w-8 cursor-ns-resize' : 'h-8 w-3 cursor-ew-resize'
                } ${activeEdge === idx ? 'scale-110 bg-emerald-400' : 'bg-blue-500/90 hover:bg-blue-400'}`}
                title="Kéo cạnh"
              />
            );
          })}

          {corners.map((c, idx) => (
            <button
              key={idx}
              type="button"
              onMouseDown={() => {
                setActiveCorner(idx);
                setLoupeFocus({ x: c.x, y: c.y, label: `Góc #${idx + 1}` });
              }}
              onTouchStart={() => {
                setActiveCorner(idx);
                setLoupeFocus({ x: c.x, y: c.y, label: `Góc #${idx + 1}` });
              }}
              style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
              className={`absolute -ml-4 -mt-4 flex h-8 w-8 cursor-move items-center justify-center rounded-full border-2 border-white shadow-lg transition-transform ${
                activeCorner === idx ? 'scale-125 bg-emerald-500' : 'bg-blue-600/90 hover:scale-110'
              }`}
              title={`Góc ${idx + 1}`}
            >
              <span className="h-2 w-2 rounded-full bg-white" />
            </button>
          ))}
        </div>

        {/* Real 2.8x Magnifying Loupe */}
        {loupeFocus && (
          <div
            className={`pointer-events-none absolute top-4 z-20 flex flex-col items-center rounded-2xl border-2 border-blue-400/80 bg-slate-900/95 p-2 shadow-2xl ${
              loupeOnRight ? 'right-4' : 'left-4'
            }`}
          >
            <canvas ref={loupeCanvasRef} width={132} height={132} className="h-32 w-32 rounded-xl border border-slate-700" />
            <div className="mt-1.5 text-[11px] font-semibold text-emerald-300">
              {loupeFocus.label} · X: {Math.round(loupeFocus.x * 100)}% · Y: {Math.round(loupeFocus.y * 100)}%
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white outline-none sm:text-sm"
            title="Loại tài liệu"
          >
            <option value="page">Loại: Trang giấy (A4)</option>
            <option value="id_card">Loại: Thẻ CCCD / Giấy tờ</option>
            <option value="receipt">Loại: Hóa đơn / Biên lai</option>
            <option value="whiteboard">Loại: Bảng trắng</option>
            <option value="photo">Loại: Ảnh chụp</option>
          </select>
          <button
            onClick={handleFullImage}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 sm:text-sm"
          >
            Lấy toàn ảnh
          </button>
          <button
            onClick={handleAutoDetect}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 sm:text-sm"
          >
            Tìm mép tự động
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800">
            Hủy
          </button>
          <button
            onClick={() => onApply(corners, docType)}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Áp dụng
          </button>
        </div>
      </div>
    </div>
  );
}
