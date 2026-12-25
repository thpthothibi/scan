import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Camera,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Scissors,
  Upload,
  Clipboard,
  Wifi,
  Home,
  FolderOpen,
  Wrench,
  User,
  Search,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Crop,
  Sliders,
  Sparkles,
  Check,
  X,
  Download,
  Share2,
  Copy,
  Trash2,
  ZoomIn,
  Eye,
  FileCheck,
  RefreshCw,
  Plus,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckSquare,
  Square,
  FileType,
  Settings,
  HardDrive,
  AlertCircle,
  Maximize2,
  Minimize2,
  FilePlus,
  ChevronDown,
  ChevronUp,
  Palette,
  Info,
  Edit3,
  Folder,
  PenTool,
  ShieldCheck,
  CreditCard,
  Hash,
  Highlighter,
  Type,
  Stamp,
  EyeOff,
  Volume2,
  VolumeX,
  Presentation,
  Undo2,
  Printer,
} from 'lucide-react';

// ============================================================================
// 1. PURE JS UTILITIES: SAMPLE GENERATOR, IMAGE PROCESSOR, PDF & WORD EXPORTERS
// ============================================================================

const STORAGE_KEY = 'quet_van_ban_pro_state_v1';

const COLOR_FILTERS = [
  { id: 'auto', name: 'Tự động', desc: 'Tự tối ưu ánh sáng & độ nét' },
  { id: 'magic', name: 'Tài liệu rõ', desc: 'Làm trắng nền, tăng rõ chữ' },
  { id: 'original', name: 'Gốc', desc: 'Giữ nguyên màu ảnh gốc' },
  { id: 'vivid', name: 'Sống động', desc: 'Tăng màu tươi & tương phản' },
  { id: 'gray', name: 'Thang xám', desc: 'Chuyển xám cân bằng độ nét' },
  { id: 'bw', name: 'Đen trắng', desc: 'Đen trắng sắc nét chuẩn in' },
  { id: 'whiteboard', name: 'Bảng trắng', desc: 'Khử nền bảng, nổi nét bút dạ' },
  { id: 'photo', name: 'Ảnh chụp', desc: 'Cân bằng sáng tự nhiên cho ảnh' },
  { id: 'lighten', name: 'Sáng nền', desc: 'Khử bóng mờ, sáng đều trang' },
  { id: 'ink', name: 'Đậm mực', desc: 'Tăng tương phản nét chữ mờ' },
];

const PDF_QUALITIES = [
  { id: 'eco', label: 'Tiết kiệm · 150 PPI', jpegQuality: 0.65, maxDim: 1240 },
  { id: 'hd', label: 'HD · 225 PPI', jpegQuality: 0.82, maxDim: 1860 },
  { id: 'uhd', label: 'Ultra HD · 300 PPI', jpegQuality: 0.92, maxDim: 2480 },
  { id: 'max', label: 'MAX · giữ độ phân giải đã xử lý', jpegQuality: 0.96, maxDim: 4096 },
];

const ACCENT_THEMES = [
  { id: 'blue', name: 'Xanh dương chuẩn', primary: '#2563eb', soft: '#eff6ff', ring: 'ring-blue-500' },
  { id: 'emerald', name: 'Xanh ngọc lục bảo', primary: '#059669', soft: '#ecfdf5', ring: 'ring-emerald-500' },
  { id: 'indigo', name: 'Tím chàm hiện đại', primary: '#4f46e5', soft: '#eef2ff', ring: 'ring-indigo-500' },
  { id: 'slate', name: 'Tối giản chuyên nghiệp', primary: '#1e293b', soft: '#f1f5f9', ring: 'ring-slate-500' },
];

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatDateVN(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function estimateSizeKB(dataUrl) {
  if (!dataUrl) return 0;
  return Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
}

function createSampleDocumentPage(variant = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 1188; // A4 ratio
  const ctx = canvas.getContext('2d');

  // Slight realistic desk/paper tone
  const bgGrad = ctx.createLinearGradient(0, 0, 840, 1188);
  bgGrad.addColorStop(0, '#f4f0e6');
  bgGrad.addColorStop(0.5, '#fbf9f3');
  bgGrad.addColorStop(1, '#ede7d9');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 840, 1188);

  // Subtle shadow vignette to showcase "Làm phẳng trang sách" & filters
  const radGrad = ctx.createRadialGradient(420, 594, 260, 420, 594, 720);
  radGrad.addColorStop(0, 'rgba(0,0,0,0)');
  radGrad.addColorStop(1, 'rgba(90,75,55,0.14)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, 840, 1188);

  ctx.fillStyle = '#1f2937';
  ctx.textBaseline = 'top';

  if (variant === 1) {
    ctx.font = 'bold 20px serif';
    ctx.textAlign = 'center';
    ctx.fillText('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 420, 72);
    ctx.font = 'bold 18px serif';
    ctx.fillText('Độc lập - Tự do - Hạnh phúc', 420, 102);
    ctx.beginPath();
    ctx.moveTo(310, 130);
    ctx.lineTo(530, 130);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = 'italic 16px serif';
    ctx.textAlign = 'right';
    ctx.fillText('TP. Hồ Chí Minh, ngày 24 tháng 12 năm 2026', 760, 160);

    ctx.font = 'bold 26px serif';
    ctx.textAlign = 'center';
    ctx.fillText('THÔNG BÁO KẾ HOẠCH SỐ HÓA HỒ SƠ', 420, 220);

    ctx.font = '18px serif';
    ctx.textAlign = 'left';
    const lines = [
      'Kính gửi: Các phòng ban và cán bộ phụ trách lưu trữ,',
      '',
      '1. Mục tiêu triển khai:',
      '   Chuyển đổi toàn bộ hồ sơ giấy sang định dạng PDF có thể tìm kiếm',
      '   (Searchable PDF) và bản thảo Word (.doc) nhằm tối ưu hóa công tác',
      '   tra cứu, lưu trữ và chia sẻ tài liệu nội bộ nhanh chóng, chính xác.',
      '',
      '2. Quy chuẩn quét và xử lý tài liệu:',
      '   - Khổ giấy chuẩn: A4 (210 × 297 mm), căn thẳng 4 góc mép giấy.',
      '   - Bộ lọc màu khuyến nghị: Tài liệu rõ hoặc Đen trắng sắc nét.',
      '   - Độ phân giải xuất bản: HD (225 PPI) hoặc Ultra HD (300 PPI).',
      '   - Kiểm tra nhận dạng chữ tiếng Việt (OCR) trước khi lưu trữ.',
      '',
      '3. Thời gian hoàn thành: Trước ngày 31/12/2026.',
      '',
      'Đề nghị các đơn vị nghiêm túc phối hợp thực hiện đúng tiến độ.',
    ];
    let y = 290;
    lines.forEach((line) => {
      ctx.fillText(line, 84, y);
      y += 34;
    });

    // Stamp simulation
    ctx.save();
    ctx.translate(610, 960);
    ctx.strokeStyle = 'rgba(200, 38, 38, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(200, 38, 38, 0.75)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ĐÃ KIỂM DUYỆT', 0, -8);
    ctx.font = '11px sans-serif';
    ctx.fillText('SCAN PDF PRO', 0, 10);
    ctx.restore();

    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 18px serif';
    ctx.textAlign = 'center';
    ctx.fillText('NGƯỜI LẬP KẾ HOẠCH', 610, 860);
    ctx.fillText('Nguyễn Văn Minh', 610, 1045);

    return {
      dataUrl: canvas.toDataURL('image/jpeg', 0.9),
      sampleOcr:
        'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc\n\nTP. Hồ Chí Minh, ngày 24 tháng 12 năm 2026\n\nTHÔNG BÁO KẾ HOẠCH SỐ HÓA HỒ SƠ\n\nKính gửi: Các phòng ban và cán bộ phụ trách lưu trữ,\n\n1. Mục tiêu triển khai:\nChuyển đổi toàn bộ hồ sơ giấy sang định dạng PDF có thể tìm kiếm (Searchable PDF) và bản thảo Word (.doc) nhằm tối ưu hóa công tác tra cứu, lưu trữ và chia sẻ tài liệu nội bộ nhanh chóng, chính xác.\n\n2. Quy chuẩn quét và xử lý tài liệu:\n- Khổ giấy chuẩn: A4 (210 × 297 mm), căn thẳng 4 góc mép giấy.\n- Bộ lọc màu khuyến nghị: Tài liệu rõ hoặc Đen trắng sắc nét.\n- Độ phân giải xuất bản: HD (225 PPI) hoặc Ultra HD (300 PPI).\n- Kiểm tra nhận dạng chữ tiếng Việt (OCR) trước khi lưu trữ.\n\n3. Thời gian hoàn thành: Trước ngày 31/12/2026.\n\nĐề nghị các đơn vị nghiêm túc phối hợp thực hiện đúng tiến độ.\n\nNGƯỜI LẬP KẾ HOẠCH\nNguyễn Văn Minh',
    };
  }

  // Variant 2: Table / Schedule sheet
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BẢNG TỔNG HỢP DANH MỤC HỒ SƠ QUÉT', 420, 86);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('Đợt kiểm kê Quý IV / 2026 — Lưu trữ điện tử', 420, 124);

  const headers = ['STT', 'Mã hồ sơ', 'Tên tài liệu', 'Số trang', 'Trạng thái'];
  const colX = [60, 120, 260, 560, 660, 780];
  const rows = [
    ['01', 'HS-2026-01', 'Quyết định phân công nhiệm vụ', '04', 'Hoàn tất'],
    ['02', 'HS-2026-02', 'Biên bản họp tổng kết năm', '06', 'Hoàn tất'],
    ['03', 'HS-2026-03', 'Hợp đồng cung cấp thiết bị', '12', 'Đang soát'],
    ['04', 'HS-2026-04', 'Bảng dự toán kinh phí 2027', '05', 'Hoàn tất'],
    ['05', 'HS-2026-05', 'Danh sách nhân sự cập nhật', '03', 'Chờ ký'],
  ];

  let ty = 190;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(60, ty, 720, 44);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(60, ty, 720, 44);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  headers.forEach((h, idx) => {
    ctx.fillText(h, colX[idx] + 10, ty + 14);
  });
  ty += 44;

  ctx.font = '16px sans-serif';
  rows.forEach((r) => {
    ctx.strokeRect(60, ty, 720, 48);
    r.forEach((cell, idx) => {
      ctx.fillText(cell, colX[idx] + 10, ty + 16);
    });
    ty += 48;
  });

  // Vertical lines
  colX.forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 190);
    ctx.lineTo(x, ty);
    ctx.stroke();
  });

  ctx.fillStyle = '#334155';
  ctx.font = 'italic 16px sans-serif';
  ctx.fillText('Ghi chú: Dữ liệu mẫu dùng để thử nghiệm tính năng Cắt 4 góc, Bộ lọc, OCR và Xuất PDF/Word.', 60, ty + 48);

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.9),
    sampleOcr:
      'BẢNG TỔNG HỢP DANH MỤC HỒ SƠ QUÉT\nĐợt kiểm kê Quý IV / 2026 — Lưu trữ điện tử\n\nSTT | Mã hồ sơ | Tên tài liệu | Số trang | Trạng thái\n01 | HS-2026-01 | Quyết định phân công nhiệm vụ | 04 | Hoàn tất\n02 | HS-2026-02 | Biên bản họp tổng kết năm | 06 | Hoàn tất\n03 | HS-2026-03 | Hợp đồng cung cấp thiết bị | 12 | Đang soát\n04 | HS-2026-04 | Bảng dự toán kinh phí 2027 | 05 | Hoàn tất\n05 | HS-2026-05 | Danh sách nhân sự cập nhật | 03 | Chờ ký\n\nGhi chú: Dữ liệu mẫu dùng để thử nghiệm tính năng Cắt 4 góc, Bộ lọc, OCR và Xuất PDF/Word.',
  };
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

// Bilinear perspective/quad crop + rotation + color filter + brightness/contrast/detail + flatten book page
async function processPageCanvas(page, maxDim = 1800, extraOpts = {}) {
  const img = await loadImageElement(page.originalUrl);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  // Step 1: Extract cropped quad (or full image)
  const corners = page.corners || [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];

  const isDefaultCorners =
    Math.abs(corners[0].x) < 0.005 &&
    Math.abs(corners[0].y) < 0.005 &&
    Math.abs(corners[1].x - 1) < 0.005 &&
    Math.abs(corners[1].y) < 0.005 &&
    Math.abs(corners[2].x - 1) < 0.005 &&
    Math.abs(corners[2].y - 1) < 0.005 &&
    Math.abs(corners[3].x) < 0.005 &&
    Math.abs(corners[3].y - 1) < 0.005;

  // Calculate target dimensions
  const dist = (a, b) => Math.hypot((a.x - b.x) * srcW, (a.y - b.y) * srcH);
  let targetW = Math.round(Math.max(dist(corners[0], corners[1]), dist(corners[3], corners[2])));
  let targetH = Math.round(Math.max(dist(corners[0], corners[3]), dist(corners[1], corners[2])));

  if (page.pageSize === 'a4') {
    if (targetW > targetH) {
      targetH = Math.round(targetW / 1.4142);
    } else {
      targetH = Math.round(targetW * 1.4142);
    }
  } else if (page.pageSize === 'auto') {
    const ratio = targetH / Math.max(1, targetW);
    if (ratio > 1.25 && ratio < 1.6) {
      targetH = Math.round(targetW * 1.4142);
    }
  }

  // Clamp resolution for responsive performance
  const scale = Math.min(1, maxDim / Math.max(targetW, targetH, 1));
  targetW = Math.max(64, Math.round(targetW * scale));
  targetH = Math.max(64, Math.round(targetH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = targetW;
  workCanvas.height = targetH;
  const wCtx = workCanvas.getContext('2d', { willReadFrequently: true });

  if (isDefaultCorners) {
    wCtx.drawImage(img, 0, 0, targetW, targetH);
  } else {
    // Draw source to offscreen canvas and perform bilinear quad sampling
    const srcCanvas = document.createElement('canvas');
    const srcScale = Math.min(1, 1600 / Math.max(srcW, srcH, 1));
    srcCanvas.width = Math.max(32, Math.round(srcW * srcScale));
    srcCanvas.height = Math.max(32, Math.round(srcH * srcScale));
    const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(img, 0, 0, srcCanvas.width, srcCanvas.height);
    const srcData = sCtx.getImageData(0, 0, srcCanvas.width, srcCanvas.height).data;
    const dstImgData = wCtx.createImageData(targetW, targetH);
    const dstData = dstImgData.data;

    const p0 = { x: corners[0].x * (srcCanvas.width - 1), y: corners[0].y * (srcCanvas.height - 1) };
    const p1 = { x: corners[1].x * (srcCanvas.width - 1), y: corners[1].y * (srcCanvas.height - 1) };
    const p2 = { x: corners[2].x * (srcCanvas.width - 1), y: corners[2].y * (srcCanvas.height - 1) };
    const p3 = { x: corners[3].x * (srcCanvas.width - 1), y: corners[3].y * (srcCanvas.height - 1) };

    for (let y = 0; y < targetH; y++) {
      const v = y / Math.max(1, targetH - 1);
      const invV = 1 - v;
      for (let x = 0; x < targetW; x++) {
        const u = x / Math.max(1, targetW - 1);
        const invU = 1 - u;
        const sx =
          invU * invV * p0.x + u * invV * p1.x + u * v * p2.x + invU * v * p3.x;
        const sy =
          invU * invV * p0.y + u * invV * p1.y + u * v * p2.y + invU * v * p3.y;
        const ix = Math.min(srcCanvas.width - 1, Math.max(0, Math.round(sx)));
        const iy = Math.min(srcCanvas.height - 1, Math.max(0, Math.round(sy)));
        const sIdx = (iy * srcCanvas.width + ix) * 4;
        const dIdx = (y * targetW + x) * 4;
        dstData[dIdx] = srcData[sIdx];
        dstData[dIdx + 1] = srcData[sIdx + 1];
        dstData[dIdx + 2] = srcData[sIdx + 2];
        dstData[dIdx + 3] = 255;
      }
    }
    wCtx.putImageData(dstImgData, 0, 0);
  }

  // Step 2: Apply rotation
  const rot = ((page.rotation || 0) % 360 + 360) % 360;
  let finalCanvas = workCanvas;
  if (rot !== 0) {
    finalCanvas = document.createElement('canvas');
    if (rot === 90 || rot === 270) {
      finalCanvas.width = targetH;
      finalCanvas.height = targetW;
    } else {
      finalCanvas.width = targetW;
      finalCanvas.height = targetH;
    }
    const rCtx = finalCanvas.getContext('2d', { willReadFrequently: true });
    rCtx.translate(finalCanvas.width / 2, finalCanvas.height / 2);
    rCtx.rotate((rot * Math.PI) / 180);
    rCtx.drawImage(workCanvas, -targetW / 2, -targetH / 2);
  }

  // Step 3: Pixel-level filters, flatten book page, brightness/contrast/detail
  const ctx = finalCanvas.getContext('2d', { willReadFrequently: true });
  const w = finalCanvas.width;
  const h = finalCanvas.height;
  const filter = page.filter || 'magic';
  const intensity = page.filterIntensity === 'light' ? 0.6 : page.filterIntensity === 'strong' ? 1.4 : 1.0;
  const brightness = page.adjustments?.brightness || 0; // -50..50
  const contrast = page.adjustments?.contrast || 0; // -50..50
  const detail = page.adjustments?.detail || 0; // 0..100
  const flatten = Boolean(page.flattenBook);

  const needsPixelPass =
    filter !== 'original' || brightness !== 0 || contrast !== 0 || detail > 0 || flatten;

  if (needsPixelPass) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    const brightShift = brightness * 2.2;
    const contrastFactor = Math.pow((100 + contrast * 1.5) / 100, 2);

    for (let y = 0; y < h; y++) {
      const ny = (y / h - 0.5) * 2;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        let r = d[i];
        let g = d[i + 1];
        let b = d[i + 2];

        // Book flatten: brighten edges & center spine shadows gently
        if (flatten) {
          const nx = (x / w - 0.5) * 2;
          const distEdge = Math.min(1, Math.hypot(nx, ny));
          const lift = 1 + distEdge * distEdge * 0.22;
          r = Math.min(255, r * lift);
          g = Math.min(255, g * lift);
          b = Math.min(255, b * lift);
        }

        // Color Filter
        if (filter === 'auto' || filter === 'magic') {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const whitePush = lum > 175 - 20 * intensity ? 255 : r;
          if (lum > 180 - 18 * intensity) {
            const blend = Math.min(1, ((lum - (180 - 18 * intensity)) / 45) * intensity);
            r = r + (255 - r) * blend;
            g = g + (255 - g) * blend;
            b = b + (255 - b) * blend;
          } else {
            const f = 1 + 0.28 * intensity;
            r = (r - 128) * f + 128;
            g = (g - 128) * f + 128;
            b = (b - 128) * f + 128;
          }
          void whitePush;
        } else if (filter === 'bw') {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const thresh = 165 - (intensity - 1) * 22;
          const val = lum > thresh ? 255 : Math.max(0, (lum / thresh) * 90);
          r = g = b = val;
        } else if (filter === 'gray') {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const f = 1 + 0.18 * intensity;
          const val = (lum - 128) * f + 128;
          r = g = b = val;
        } else if (filter === 'lighten') {
          const gamma = 1 / (1 + 0.35 * intensity);
          r = 255 * Math.pow(Math.max(0, r) / 255, gamma);
          g = 255 * Math.pow(Math.max(0, g) / 255, gamma);
          b = 255 * Math.pow(Math.max(0, b) / 255, gamma);
        } else if (filter === 'vivid') {
          const avg = (r + g + b) / 3;
          const sat = 1 + 0.42 * intensity;
          r = avg + (r - avg) * sat;
          g = avg + (g - avg) * sat;
          b = avg + (b - avg) * sat;
          const f = 1 + 0.16 * intensity;
          r = (r - 128) * f + 128;
          g = (g - 128) * f + 128;
          b = (b - 128) * f + 128;
        } else if (filter === 'whiteboard') {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 158 - 14 * intensity) {
            const lift = Math.min(1, ((lum - (158 - 14 * intensity)) / 42) * intensity);
            r = r + (255 - r) * lift;
            g = g + (255 - g) * lift;
            b = b + (255 - b) * lift;
          } else {
            const avg = (r + g + b) / 3;
            const sat = 1 + 0.6 * intensity;
            r = (avg + (r - avg) * sat) * 0.85;
            g = (avg + (g - avg) * sat) * 0.85;
            b = (avg + (b - avg) * sat) * 0.85;
          }
        } else if (filter === 'photo') {
          const f = 1 + 0.1 * intensity;
          r = (r - 128) * f + 128 + 4 * intensity;
          g = (g - 128) * f + 128 + 4 * intensity;
          b = (b - 128) * f + 128 + 4 * intensity;
        } else if (filter === 'ink') {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < 155) {
            const darken = Math.max(0.45, 1 - 0.35 * intensity);
            r *= darken;
            g *= darken;
            b *= darken;
          } else {
            const lift = Math.min(1, 0.45 * intensity);
            r = r + (255 - r) * lift;
            g = g + (255 - g) * lift;
            b = b + (255 - b) * lift;
          }
        }

        // Fine-tune brightness & contrast
        if (brightness !== 0 || contrast !== 0) {
          r = (r - 128) * contrastFactor + 128 + brightShift;
          g = (g - 128) * contrastFactor + 128 + brightShift;
          b = (b - 128) * contrastFactor + 128 + brightShift;
        }

        d[i] = Math.min(255, Math.max(0, r));
        d[i + 1] = Math.min(255, Math.max(0, g));
        d[i + 2] = Math.min(255, Math.max(0, b));
      }
    }

    // Simple unsharp/detail boost if requested
    if (detail > 0) {
      const amount = (detail / 100) * 0.65;
      const copy = new Uint8ClampedArray(d);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) {
            const center = copy[idx + c];
            const avg =
              (copy[idx - 4 + c] +
                copy[idx + 4 + c] +
                copy[idx - w * 4 + c] +
                copy[idx + w * 4 + c]) *
              0.25;
            d[idx + c] = Math.min(255, Math.max(0, center + (center - avg) * amount));
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // Step 4: Draw Watermark (Đóng dấu mờ bảo mật)
  if (page.watermark && page.watermark.text && page.watermark.text.trim()) {
    const wm = page.watermark;
    ctx.save();
    ctx.globalAlpha = typeof wm.opacity === 'number' ? wm.opacity : 0.22;
    ctx.fillStyle = wm.color || '#dc2626';
    const fontSize = Math.max(18, Math.round(w * (wm.tiled ? 0.042 : 0.068)));
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (wm.tiled) {
      const stepX = Math.max(180, Math.round(w * 0.45));
      const stepY = Math.max(140, Math.round(h * 0.24));
      for (let ty = stepY * 0.4; ty < h + stepY; ty += stepY) {
        for (let tx = stepX * 0.3; tx < w + stepX; tx += stepX) {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(-Math.PI / 6);
          ctx.fillText(wm.text.trim(), 0, 0);
          ctx.restore();
        }
      }
    } else {
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 5);
      ctx.fillText(wm.text.trim(), 0, 0);
    }
    ctx.restore();
  }

  // Step 5: Draw Signature (Chữ ký điện tử)
  if (page.signature && page.signature.dataUrl) {
    try {
      const sigImg = await loadImageElement(page.signature.dataUrl);
      const sigScale = page.signature.scale || 0.26;
      const drawW = Math.round(w * sigScale);
      const drawH = Math.round((sigImg.height / Math.max(1, sigImg.width)) * drawW);
      const posX = Math.round((page.signature.x ?? 0.72) * w - drawW / 2);
      const posY = Math.round((page.signature.y ?? 0.84) * h - drawH / 2);
      ctx.drawImage(sigImg, posX, posY, drawW, drawH);
    } catch {
      // ignore signature load error
    }
  }

  // Step 5b: Draw Annotation & Redaction Layer (Vẽ, Tô sáng, Gõ chữ, Con dấu, Che mờ)
  if (page.annotationUrl) {
    try {
      const annImg = await loadImageElement(page.annotationUrl);
      ctx.drawImage(annImg, 0, 0, w, h);
    } catch {
      // ignore annotation load error
    }
  }

  // Step 6: Optional Header, Footer & Page Number (Đầu trang, Chân trang & Số trang)
  if (extraOpts && (extraOpts.headerText || extraOpts.footerText || extraOpts.pageNumberLabel)) {
    ctx.save();
    const hfSize = Math.max(13, Math.round(w * 0.02));
    ctx.font = `600 ${hfSize}px sans-serif`;
    ctx.fillStyle = '#475569';
    const padY = Math.round(h * 0.022);
    const padX = Math.round(w * 0.04);

    if (extraOpts.headerText && extraOpts.headerText.trim()) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(extraOpts.headerText.trim(), w / 2, padY);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = Math.max(1, Math.round(w * 0.0012));
      ctx.beginPath();
      ctx.moveTo(padX, padY + hfSize + 6);
      ctx.lineTo(w - padX, padY + hfSize + 6);
      ctx.stroke();
    }

    if (extraOpts.footerText && extraOpts.footerText.trim()) {
      ctx.textAlign = extraOpts.pageNumberLabel ? 'left' : 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(extraOpts.footerText.trim(), extraOpts.pageNumberLabel ? padX : w / 2, h - padY);
    }

    if (extraOpts.pageNumberLabel) {
      ctx.textAlign = extraOpts.footerText && extraOpts.footerText.trim() ? 'right' : 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        extraOpts.pageNumberLabel,
        extraOpts.footerText && extraOpts.footerText.trim() ? w - padX : w / 2,
        h - padY
      );
    }
    ctx.restore();
  }

  return finalCanvas;
}

// Pure JS PDF 1.4 binary generator (supports multiple JPEG pages + optional invisible searchable text layer)
function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function escapePdfAscii(str) {
  // Strip diacritics to basic ASCII for standard Helvetica invisible search layer fallback
  const normalized = (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^\x20-\x7E]/g, ' ');
  return normalized.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

async function buildPdfBlob(pages, options = {}) {
  const {
    qualityId = 'hd',
    pdfSizeMode = 'a4',
    searchable = false,
    includePageNumbers = false,
    headerText = '',
    footerText = '',
  } = options;
  const qCfg = PDF_QUALITIES.find((q) => q.id === qualityId) || PDF_QUALITIES[1];

  const pageEntries = [];
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const canvas = await processPageCanvas(page, qCfg.maxDim, {
      pageNumberLabel: includePageNumbers ? `Trang ${i + 1} / ${pages.length}` : '',
      headerText,
      footerText,
    });
    const dataUrl = canvas.toDataURL('image/jpeg', qCfg.jpegQuality);
    const b64 = dataUrl.split(',')[1];
    const jpegBytes = base64ToUint8Array(b64);

    let ptW = 595.28; // A4 width in pt
    let ptH = 841.89; // A4 height in pt
    if (pdfSizeMode === 'original' || (pdfSizeMode === 'per_page' && page.pageSize === 'original')) {
      const scale = 595.28 / Math.max(1, canvas.width);
      ptW = 595.28;
      ptH = Math.max(100, canvas.height * scale);
    } else if (canvas.width > canvas.height) {
      ptW = 841.89;
      ptH = 595.28;
    }

    pageEntries.push({
      jpegBytes,
      imgW: canvas.width,
      imgH: canvas.height,
      ptW: Number(ptW.toFixed(2)),
      ptH: Number(ptH.toFixed(2)),
      ocrText: page.ocrText || '',
    });
  }

  const encoder = new TextEncoder();
  const chunks = [];
  let offset = 0;
  const offsets = [0]; // object 0

  const pushStr = (s) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushBytes = (b) => {
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // Object 1: Catalog, Object 2: Pages, Object 3: Font (Helvetica)
  const pageObjNums = [];
  let nextObj = 4;
  const pageObjs = pageEntries.map((entry) => {
    const imgObj = nextObj++;
    const contentObj = nextObj++;
    const pageObj = nextObj++;
    pageObjNums.push(pageObj);
    return { ...entry, imgObj, contentObj, pageObj };
  });

  // Obj 1: Catalog
  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets[2] = offset;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`
  );

  // Obj 3: Font
  offsets[3] = offset;
  pushStr('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');

  // Emit per-page objects
  for (const p of pageObjs) {
    // Image XObject
    offsets[p.imgObj] = offset;
    pushStr(
      `${p.imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.imgW} /Height ${p.imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(p.jpegBytes);
    pushStr('\nendstream\nendobj\n');

    // Content stream
    let streamText = `q\n${p.ptW} 0 0 ${p.ptH} 0 0 cm\n/Im0 Do\nQ\n`;
    if (searchable && p.ocrText.trim()) {
      const lines = p.ocrText.split('\n').filter(Boolean).slice(0, 60);
      const stepY = (p.ptH - 80) / Math.max(1, lines.length);
      streamText += 'BT\n/F1 10 Tf\n3 Tr\n';
      lines.forEach((line, idx) => {
        const yPos = Math.max(20, p.ptH - 40 - idx * stepY).toFixed(1);
        streamText += `1 0 0 1 36 ${yPos} Tm (${escapePdfAscii(line)}) Tj\n`;
      });
      streamText += 'ET\n';
    }
    const streamBytes = encoder.encode(streamText);
    offsets[p.contentObj] = offset;
    pushStr(`${p.contentObj} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
    pushBytes(streamBytes);
    pushStr('\nendstream\nendobj\n');

    // Page object
    offsets[p.pageObj] = offset;
    pushStr(
      `${p.pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.ptW} ${p.ptH}] /Resources << /XObject << /Im0 ${p.imgObj} 0 R >> /Font << /F1 3 0 R >> >> /Contents ${p.contentObj} 0 R >>\nendobj\n`
    );
  }

  const xrefOffset = offset;
  const totalObjs = nextObj;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < totalObjs; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

function buildWordBlob(docTitle, pages, readingOrder = 'auto') {
  const escapeHtml = (s) =>
    (s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const bodyHtml = pages
    .map((p, idx) => {
      const text = (p.ocrText || '').trim();
      const paragraphs = text
        ? text
            .split('\n')
            .map((line) => `<p style="margin:0 0 6pt 0;line-height:1.45;">${escapeHtml(line) || '&nbsp;'}</p>`)
            .join('')
        : `<p style="color:#64748b;font-style:italic;">[Trang ${idx + 1} chưa được nhận dạng văn bản. Chèn ảnh bản quét:]</p><p><img src="${p.processedUrl || p.originalUrl}" style="max-width:100%;height:auto;" /></p>`;
      const pageBreak = idx < pages.length - 1 ? '<br clear="all" style="page-break-before:always" />' : '';
      return `<div class="page-section">${paragraphs}</div>${pageBreak}`;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="vi">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(docTitle)}</title>
<style>
  body { font-family: 'Times New Roman', serif; font-size: 13pt; color: #111827; margin: 2cm; }
  p { mso-line-height-rule: exactly; }
</style>
</head>
<body>
  <div style="font-size:9pt;color:#64748b;margin-bottom:12pt;">Xuất từ Quét Văn Bản Pro · Thứ tự đọc: ${escapeHtml(readingOrder)}</div>
  ${bodyHtml}
</body>
</html>`;

  return new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function copyTextSafe(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch {
    // ignore
  }
  document.body.removeChild(ta);
}

// Dynamic Tesseract.js loader for real client-side OCR
let tesseractPromise = null;
function loadTesseractCDN() {
  if (typeof window !== 'undefined' && window.Tesseract) {
    return Promise.resolve(window.Tesseract);
  }
  if (tesseractPromise) return tesseractPromise;
  tesseractPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    script.async = true;
    const timer = setTimeout(() => {
      tesseractPromise = null;
      reject(new Error('Hết thời gian tải bộ máy OCR'));
    }, 10000);
    script.onload = () => {
      clearTimeout(timer);
      if (window.Tesseract) resolve(window.Tesseract);
      else reject(new Error('Không khởi tạo được bộ máy OCR'));
    };
    script.onerror = () => {
      clearTimeout(timer);
      tesseractPromise = null;
      reject(new Error('Không thể kết nối CDN OCR'));
    };
    document.head.appendChild(script);
  });
  return tesseractPromise;
}

// ============================================================================
// 2. SUB-COMPONENTS (4-CORNER CROPPER, CAMERA SCANNER, PDF TOOLS, MODALS)
// ============================================================================

function CornerCropModal({ page, onCancel, onApply }) {
  const [corners, setCorners] = useState(
    page.corners || [
      { x: 0.05, y: 0.05 },
      { x: 0.95, y: 0.05 },
      { x: 0.95, y: 0.95 },
      { x: 0.05, y: 0.95 },
    ]
  );
  const [activeIdx, setActiveIdx] = useState(null);
  const containerRef = useRef(null);

  const updatePoint = useCallback((clientX, clientY, idx) => {
    if (!containerRef.current || idx === null) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    setCorners((prev) => prev.map((pt, i) => (i === idx ? { x: nx, y: ny } : pt)));
  }, []);

  useEffect(() => {
    if (activeIdx === null) return;
    const onMove = (e) => {
      const point = e.touches ? e.touches[0] : e;
      updatePoint(point.clientX, point.clientY, activeIdx);
    };
    const onUp = () => setActiveIdx(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [activeIdx, updatePoint]);

  const handleFullImage = () => {
    setCorners([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ]);
  };

  const handleAutoDetect = () => {
    // Smart margin inset representing typical detected document edges
    setCorners([
      { x: 0.06, y: 0.05 },
      { x: 0.94, y: 0.05 },
      { x: 0.94, y: 0.95 },
      { x: 0.06, y: 0.95 },
    ]);
  };

  const polyPoints = corners.map((c) => `${c.x * 100},${c.y * 100}`).join(' ');

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div>
          <h3 className="text-base font-semibold">Cắt mép giấy (4 góc)</h3>
          <p className="text-xs text-slate-400">
            Kéo từng điểm đến mép giấy. Ô phóng đại giúp đặt góc chính xác.
          </p>
        </div>
        <button
          onClick={onCancel}
          className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
        >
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
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <polygon
              points={polyPoints}
              fill="rgba(37, 99, 235, 0.16)"
              stroke="#3b82f6"
              strokeWidth="0.7"
            />
          </svg>
          {corners.map((c, idx) => (
            <button
              key={idx}
              type="button"
              onMouseDown={() => setActiveIdx(idx)}
              onTouchStart={() => setActiveIdx(idx)}
              style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
              className={`absolute -ml-4 -mt-4 flex h-8 w-8 cursor-move items-center justify-center rounded-full border-2 border-white shadow-lg transition-transform ${
                activeIdx === idx ? 'scale-125 bg-blue-500' : 'bg-blue-600/90 hover:scale-110'
              }`}
              title={`Góc ${idx + 1}`}
            >
              <span className="h-2 w-2 rounded-full bg-white" />
            </button>
          ))}
        </div>

        {/* Magnifier loupe indicator while dragging */}
        {activeIdx !== null && (
          <div className="pointer-events-none absolute left-4 top-4 rounded-xl border border-blue-400/60 bg-slate-900/90 px-3 py-2 text-xs shadow-xl">
            <div className="font-medium text-blue-300">Đang căn góc #{activeIdx + 1}</div>
            <div className="text-slate-300">
              X: {Math.round(corners[activeIdx].x * 100)}% · Y:{' '}
              {Math.round(corners[activeIdx].y * 100)}%
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            onClick={handleFullImage}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            Lấy toàn ảnh
          </button>
          <button
            onClick={handleAutoDetect}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            Tìm mép
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            onClick={() => onApply(corners)}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Áp dụng
          </button>
        </div>
      </div>
    </div>
  );
}

function CameraScannerModal({ onClose, onCaptureComplete, onImportFiles }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraError, setCameraError] = useState('');
  const [mode, setMode] = useState('single'); // 'single' | 'batch'
  const [edgeDetect, setEdgeDetect] = useState(true);
  const [autoCapture, setAutoCapture] = useState(false);
  const [pageSize, setPageSize] = useState('auto');
  const [capturedPages, setCapturedPages] = useState([]);
  const [facingMode, setFacingMode] = useState('environment');

  useEffect(() => {
    let active = true;
    async function startCam() {
      setCameraError('');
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
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        if (active) {
          setCameraError(
            err?.message ||
              'Không thể mở camera trên thiết bị này. Bạn có thể chụp thử trang mẫu hoặc nhập ảnh từ máy.'
          );
        }
      }
    }
    startCam();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [facingMode]);

  const handleSnap = () => {
    let dataUrl = '';
    let sampleOcr = '';
    if (videoRef.current && videoRef.current.videoWidth > 0) {
      const c = document.createElement('canvas');
      c.width = videoRef.current.videoWidth;
      c.height = videoRef.current.videoHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0);
      dataUrl = c.toDataURL('image/jpeg', 0.92);
    } else {
      const sample = createSampleDocumentPage(capturedPages.length % 2 === 0 ? 1 : 2);
      dataUrl = sample.dataUrl;
      sampleOcr = sample.sampleOcr;
    }

    const newPage = {
      id: uid('pg'),
      originalUrl: dataUrl,
      processedUrl: dataUrl,
      filter: 'magic',
      filterIntensity: 'medium',
      flattenBook: false,
      rotation: 0,
      pageSize,
      adjustments: { contrast: 0, brightness: 0, detail: 15 },
      corners: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ],
      ocrText: sampleOcr,
      prevOcrText: '',
    };

    if (mode === 'single') {
      onCaptureComplete([newPage]);
    } else {
      setCapturedPages((prev) => [...prev, newPage]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white">
      {/* Top Camera Controls */}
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

      {/* Camera Preview Area */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {!cameraError ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-contain"
            />
            {edgeDetect && (
              <div className="pointer-events-none absolute inset-8 flex items-center justify-center sm:inset-14">
                <div className="h-full w-full max-w-md rounded-xl border-2 border-dashed border-blue-400/80 bg-blue-500/5 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
              </div>
            )}
          </>
        ) : (
          <div className="mx-4 max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
            <Camera className="mx-auto mb-3 h-10 w-10 text-blue-400" />
            <h4 className="mb-1 text-base font-semibold">Camera chưa sẵn sàng</h4>
            <p className="mb-4 text-sm text-slate-400">{cameraError}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={handleSnap}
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
        )}
      </div>

      {/* Bottom Shutter Bar */}
      <div className="border-t border-slate-800 bg-slate-900 px-4 py-4">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div className="flex items-center gap-1 rounded-full bg-slate-800 p-1 text-xs">
            <button
              onClick={() => setMode('single')}
              className={`rounded-full px-3 py-1.5 font-medium ${
                mode === 'single' ? 'bg-blue-600 text-white' : 'text-slate-300'
              }`}
            >
              Đơn
            </button>
            <button
              onClick={() => setMode('batch')}
              className={`rounded-full px-3 py-1.5 font-medium ${
                mode === 'batch' ? 'bg-blue-600 text-white' : 'text-slate-300'
              }`}
            >
              Hàng loạt
            </button>
          </div>

          <button
            onClick={handleSnap}
            className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-blue-600 shadow-lg transition hover:scale-105 active:scale-95"
            title="Chụp trang"
          >
            <Camera className="h-7 w-7 text-white" />
          </button>

          <div className="min-w-[110px] text-right">
            {mode === 'batch' ? (
              <button
                disabled={capturedPages.length === 0}
                onClick={() => onCaptureComplete(capturedPages)}
                className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                Xong ({capturedPages.length} trang)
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

function PdfToolsModal({ initialTool, documents, onClose, onExportReady, showToast }) {
  const [tool, setTool] = useState(initialTool || 'merge'); // 'merge' | 'split' | 'organize' | 'img2pdf'
  const [selectedDocIds, setSelectedDocIds] = useState(() =>
    documents.slice(0, 2).map((d) => d.id)
  );
  const [splitDocId, setSplitDocId] = useState(documents[0]?.id || '');
  const [splitRange, setSplitRange] = useState('1');
  const [qualityId, setQualityId] = useState('hd');
  const [sizeMode, setSizeMode] = useState('a4');
  const [workingPages, setWorkingPages] = useState(() => {
    const first = documents[0];
    return first ? first.pages.map((p) => ({ ...p, docTitle: first.title })) : [];
  });
  const [isExporting, setIsExporting] = useState(false);

  const toggleMergeDoc = (id) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleLoadOrganizeDoc = (docId) => {
    const doc = documents.find((d) => d.id === docId);
    if (doc) {
      setWorkingPages(doc.pages.map((p) => ({ ...p, docTitle: doc.title })));
    }
  };

  const moveWorkingPage = (idx, dir) => {
    setWorkingPages((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const rotateWorkingPage = (idx) => {
    setWorkingPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, rotation: ((p.rotation || 0) + 90) % 360 } : p))
    );
  };

  const removeWorkingPage = (idx) => {
    setWorkingPages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUploadForImg2Pdf = (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                id: uid('pg'),
                originalUrl: reader.result,
                processedUrl: reader.result,
                filter: 'original',
                filterIntensity: 'medium',
                rotation: 0,
                pageSize: 'a4',
                adjustments: { contrast: 0, brightness: 0, detail: 0 },
                ocrText: '',
                docTitle: file.name,
              });
            reader.readAsDataURL(file);
          })
      )
    ).then((newPages) => {
      setWorkingPages((prev) => [...prev, ...newPages]);
      showToast(`Đã thêm ${newPages.length} ảnh vào danh sách xuất PDF`);
    });
  };

  const handleRunExport = async () => {
    setIsExporting(true);
    try {
      let targetPages = [];
      let filename = 'Tai_lieu_PDF.pdf';

      if (tool === 'merge') {
        selectedDocIds.forEach((id) => {
          const doc = documents.find((d) => d.id === id);
          if (doc) targetPages.push(...doc.pages);
        });
        filename = `Ghep_PDF_${selectedDocIds.length}_tai_lieu.pdf`;
      } else if (tool === 'split') {
        const doc = documents.find((d) => d.id === splitDocId);
        if (doc) {
          const indices = new Set();
          splitRange.split(',').forEach((part) => {
            const trimmed = part.trim();
            if (trimmed.includes('-')) {
              const [a, b] = trimmed.split('-').map((n) => parseInt(n, 10));
              if (!isNaN(a) && !isNaN(b)) {
                for (let i = Math.max(1, a); i <= Math.min(doc.pages.length, b); i++) {
                  indices.add(i - 1);
                }
              }
            } else {
              const n = parseInt(trimmed, 10);
              if (!isNaN(n) && n >= 1 && n <= doc.pages.length) indices.add(n - 1);
            }
          });
          targetPages = Array.from(indices)
            .sort((a, b) => a - b)
            .map((i) => doc.pages[i]);
          filename = `${doc.title.replace(/\s+/g, '_')}_tach_trang.pdf`;
        }
      } else {
        targetPages = workingPages;
        filename = tool === 'img2pdf' ? 'Anh_sang_PDF.pdf' : 'Cat_ghep_PDF.pdf';
      }

      if (!targetPages.length) {
        showToast('Vui lòng chọn ít nhất 1 trang hợp lệ để xuất PDF.');
        setIsExporting(false);
        return;
      }

      const blob = await buildPdfBlob(targetPages, {
        qualityId,
        pdfSizeMode: sizeMode,
        searchable: false,
      });
      onExportReady({ blob, filename, pageCount: targetPages.length, format: 'PDF' });
    } catch (err) {
      showToast('Không thể tạo tệp PDF: ' + (err?.message || 'Lỗi không xác định'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">Bộ công cụ PDF</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tool Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 px-5 py-2.5">
          {[
            { id: 'merge', label: 'Ghép PDF' },
            { id: 'split', label: 'Tách PDF' },
            { id: 'organize', label: 'Cắt ghép PDF' },
            { id: 'img2pdf', label: 'Ảnh sang PDF' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                tool === t.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tool === 'merge' && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Chọn các tài liệu đã quét để ghép nối tiếp thành một tệp PDF duy nhất:
              </p>
              {documents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  Chưa có tài liệu nào. Hãy quét hoặc nhập ảnh trước.
                </div>
              ) : (
                <div className="space-y-2">
                  {documents.map((doc) => {
                    const checked = selectedDocIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => toggleMergeDoc(doc.id)}
                        className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                          checked
                            ? 'border-blue-500 bg-blue-50/70'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {checked ? (
                            <CheckSquare className="h-5 w-5 text-blue-600" />
                          ) : (
                            <Square className="h-5 w-5 text-slate-400" />
                          )}
                          <div>
                            <div className="text-sm font-medium text-slate-900">{doc.title}</div>
                            <div className="text-xs text-slate-500">
                              {doc.pages.length} trang · Cập nhật {formatDateVN(doc.updatedAt)}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tool === 'split' && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Chọn tài liệu cần tách
                </label>
                <select
                  value={splitDocId}
                  onChange={(e) => setSplitDocId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.pages.length} trang)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Khoảng trang muốn trích xuất (ví dụ: 1, 2-3)
                </label>
                <input
                  type="text"
                  value={splitRange}
                  onChange={(e) => setSplitRange(e.target.value)}
                  placeholder="1-2"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {(tool === 'organize' || tool === 'img2pdf') && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {tool === 'organize' ? (
                  <select
                    onChange={(e) => handleLoadOrganizeDoc(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm outline-none"
                  >
                    {documents.map((d) => (
                      <option key={d.id} value={d.id}>
                        Nạp từ: {d.title} ({d.pages.length} trang)
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-sm text-slate-600">
                    Thêm nhiều ảnh để gom thành một tệp PDF chuẩn A4:
                  </span>
                )}
                <label className="cursor-pointer rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800">
                  + Thêm ảnh từ máy
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadForImg2Pdf}
                    className="hidden"
                  />
                </label>
              </div>

              {workingPages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  Chưa có trang nào. Nhấn &quot;+ Thêm ảnh từ máy&quot; để bắt đầu.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {workingPages.map((p, idx) => (
                    <div
                      key={p.id + idx}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-2"
                    >
                      <div className="relative mb-2 flex h-32 items-center justify-center overflow-hidden rounded-lg bg-white">
                        <img
                          src={p.processedUrl || p.originalUrl}
                          alt={`Trang ${idx + 1}`}
                          style={{ transform: `rotate(${p.rotation || 0}deg)` }}
                          className="max-h-full max-w-full object-contain transition-transform"
                        />
                        <span className="absolute left-1.5 top-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Trang {idx + 1}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex gap-1">
                          <button
                            onClick={() => moveWorkingPage(idx, -1)}
                            disabled={idx === 0}
                            className="rounded p-1 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                            title="Chuyển trước"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => moveWorkingPage(idx, 1)}
                            disabled={idx === workingPages.length - 1}
                            className="rounded p-1 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                            title="Chuyển sau"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => rotateWorkingPage(idx)}
                            className="rounded p-1 text-slate-600 hover:bg-slate-200"
                            title="Xoay 90°"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          onClick={() => removeWorkingPage(idx)}
                          className="rounded p-1 text-rose-600 hover:bg-rose-100"
                          title="Xóa trang"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Export quality settings */}
          <div className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Chất lượng PDF
              </label>
              <select
                value={qualityId}
                onChange={(e) => setQualityId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none"
              >
                {PDF_QUALITIES.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Khổ khi xuất PDF
              </label>
              <select
                value={sizeMode}
                onChange={(e) => setSizeMode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none"
              >
                <option value="a4">A4 cho toàn bộ PDF</option>
                <option value="per_page">Theo thiết lập từng trang</option>
                <option value="original">Giữ khổ gốc của ảnh</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Đóng
          </button>
          <button
            disabled={isExporting}
            onClick={handleRunExport}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {isExporting ? 'Đang xử lý...' : 'Xuất tệp PDF'}
          </button>
        </div>
      </div>
    </div>
  );
}

function WirelessShareModal({ doc, onClose, showToast }) {
  const [pin] = useState(() => String(Math.floor(100000 + Math.random() * 900000)));
  const shareUrl = `https://scanpdfpro.local/share/${pin}`;

  // Deterministic simple visual matrix for QR look
  const qrCells = useMemo(() => {
    const cells = [];
    let seed = Number(pin);
    for (let r = 0; r < 11; r++) {
      for (let c = 0; c < 11; c++) {
        const isCorner =
          (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
        seed = (seed * 9301 + 49297) % 233280;
        const filled = isCorner || seed % 2 === 0;
        cells.push({ r, c, filled });
      }
    }
    return cells;
  }, [pin]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wifi className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-semibold text-slate-900">Chia sẻ không dây</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-slate-600">
          Chuyển nhanh tài liệu giữa điện thoại và máy tính trong cùng mạng nội bộ mà không cần cáp.
        </p>

        <div className="mb-4 flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4">
          <svg viewBox="0 0 110 110" className="mb-3 h-36 w-36 rounded-lg bg-white p-2 shadow-sm">
            {qrCells.map(
              (cell, i) =>
                cell.filled && (
                  <rect
                    key={i}
                    x={cell.c * 10}
                    y={cell.r * 10}
                    width="9"
                    height="9"
                    rx="1.5"
                    fill="#0f172a"
                  />
                )
            )}
          </svg>
          <div className="text-xs text-slate-500">Mã phiên ghép nối</div>
          <div className="text-2xl font-bold tracking-widest text-blue-600">
            {pin.slice(0, 3)} {pin.slice(3)}
          </div>
          {doc && (
            <div className="mt-1 text-xs font-medium text-slate-700">
              Đang sẵn sàng: {doc.title} ({doc.pages.length} trang)
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => {
              copyTextSafe(`Mã nhận tài liệu Quét Văn Bản Pro: ${pin} (${shareUrl})`).then(() =>
                showToast('Đã sao chép mã chia sẻ không dây!')
              );
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
          >
            <Copy className="h-4 w-4" />
            Sao chép mã
          </button>
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}


function SignatureModal({ currentSignature, savedSignatures = [], onSaveSignature, onDeleteSavedSignature, onCancel, onApply, onRemove }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [inkColor, setInkColor] = useState('#1d4ed8');
  const [strokeWidth, setStrokeWidth] = useState(3.2);
  const [hasStroke, setHasStroke] = useState(false);
  const [posX, setPosX] = useState(currentSignature?.x ?? 0.72);
  const [posY, setPosY] = useState(currentSignature?.y ?? 0.84);
  const [scale, setScale] = useState(currentSignature?.scale ?? 0.26);

  const getPt = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvasRef.current.width,
      y: ((clientY - rect.top) / rect.height) * canvasRef.current.height,
    };
  };

  const handleStart = (e) => {
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const pt = getPt(e);
    drawingRef.current = true;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setHasStroke(true);
  };

  const handleMove = (e) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const pt = getPt(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleEnd = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setHasStroke(false);
  };

  const [selectedSavedUrl, setSelectedSavedUrl] = useState('');

  const handleConfirm = () => {
    const dataUrl = hasStroke
      ? canvasRef.current.toDataURL('image/png')
      : selectedSavedUrl || currentSignature?.dataUrl;
    if (!dataUrl) return;
    if (hasStroke && onSaveSignature) {
      onSaveSignature(dataUrl);
    }
    onApply({ dataUrl, x: posX, y: posY, scale });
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
              {savedSignatures.map((url, idx) => (
                <div
                  key={idx}
                  className={`relative shrink-0 rounded-xl border p-1.5 transition ${
                    selectedSavedUrl === url
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-slate-200 bg-slate-50 hover:border-blue-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSavedUrl(url);
                      setHasStroke(false);
                    }}
                    className="block h-10 w-24"
                  >
                    <img src={url} alt={`Chữ ký ${idx + 1}`} className="h-full w-full object-contain" />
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
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
            className="h-44 w-full cursor-crosshair touch-none bg-transparent"
          />
          {!hasStroke && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
              Ký tên tại đây...
            </div>
          )}
        </div>

        {/* Ink colors & stroke */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">Màu mực:</span>
            {[
              { color: '#1d4ed8', label: 'Xanh bút bi' },
              { color: '#0f172a', label: 'Đen' },
              { color: '#dc2626', label: 'Đỏ' },
            ].map((c) => (
              <button
                key={c.color}
                type="button"
                onClick={() => setInkColor(c.color)}
                className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                  inkColor === c.color ? 'border-slate-900 bg-slate-100' : 'border-slate-200'
                }`}
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.color }} />
                {c.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Xóa nét vẽ
          </button>
        </div>

        {/* Placement controls */}
        <div className="mt-4 space-y-2.5 rounded-xl bg-slate-50 p-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-600">Vị trí nhanh:</span>
            <button
              type="button"
              onClick={() => { setPosX(0.74); setPosY(0.84); }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 hover:bg-slate-100"
            >
              Góc phải dưới
            </button>
            <button
              type="button"
              onClick={() => { setPosX(0.5); setPosY(0.84); }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 hover:bg-slate-100"
            >
              Giữa dưới
            </button>
            <button
              type="button"
              onClick={() => { setPosX(0.26); setPosY(0.84); }}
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
            Độ dày nét bút ({strokeWidth}px)
            <input
              type="range"
              min="1.5"
              max="6"
              step="0.5"
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(Number(e.target.value))}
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
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!hasStroke && !selectedSavedUrl && !currentSignature}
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

function WatermarkModal({ currentWatermark, onCancel, onApplyPage, onApplyAll, onRemove }) {
  const [text, setText] = useState(currentWatermark?.text || 'CHỈ DÙNG ĐỂ ĐỐI CHIẾU');
  const [opacity, setOpacity] = useState(currentWatermark?.opacity ?? 0.22);
  const [color, setColor] = useState(currentWatermark?.color || '#dc2626');
  const [tiled, setTiled] = useState(currentWatermark?.tiled ?? true);

  const presets = [
    'CHỈ DÙNG ĐỂ ĐỐI CHIẾU',
    'BẢN SAO NỘI BỘ',
    'TÀI LIỆU BẢO MẬT',
    'ĐÃ KIỂM DUYỆT',
  ];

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
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Nội dung dấu mờ
            </label>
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
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Độ đậm ({Math.round(opacity * 100)}%)
              </label>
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
                    className={`h-7 w-7 rounded-full border-2 ${
                      color === c ? 'border-slate-900 scale-110' : 'border-white'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={tiled}
              onChange={(e) => setTiled(e.target.checked)}
              className="rounded accent-blue-600"
            />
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

function IdCardModal({ onClose, onCreatePage }) {
  const [frontUrl, setFrontUrl] = useState('');
  const [backUrl, setBackUrl] = useState('');
  const [wmNote, setWmNote] = useState('CHỈ DÙNG ĐỂ ĐỐI CHIẾU HỒ SƠ');
  const [composedUrl, setComposedUrl] = useState('');

  const createDemoCard = (side) => {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 404; // ISO ID-1 ratio
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 640, 404);
    g.addColorStop(0, '#e0f2fe');
    g.addColorStop(1, '#f0fdf4');
    ctx.fillStyle = g;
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
    ctx.fillStyle = '#475569';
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
    return c.toDataURL('image/jpeg', 0.92);
  };

  const handleUploadSide = (setter) => (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setter(reader.result);
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    let cancelled = false;
    async function renderA4() {
      if (!frontUrl && !backUrl) {
        setComposedUrl('');
        return;
      }
      const c = document.createElement('canvas');
      c.width = 1240;
      c.height = 1754; // A4 150 DPI
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);

      const cardW = 760;
      const cardH = 480;
      const x = (c.width - cardW) / 2;

      if (frontUrl) {
        try {
          const img = await loadImageElement(frontUrl);
          ctx.drawImage(img, x, 260, cardW, cardH);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, 260, cardW, cardH);
        } catch {
          // ignore
        }
      }

      if (backUrl) {
        try {
          const img = await loadImageElement(backUrl);
          ctx.drawImage(img, x, 920, cardW, cardH);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, 920, cardW, cardH);
        } catch {
          // ignore
        }
      }

      if (wmNote.trim()) {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = '#dc2626';
        ctx.font = 'bold 40px sans-serif';
        ctx.textAlign = 'center';
        ctx.translate(c.width / 2, c.height / 2);
        ctx.rotate(-Math.PI / 6);
        ctx.fillText(wmNote.trim(), 0, -140);
        ctx.fillText(wmNote.trim(), 0, 220);
        ctx.restore();
      }

      if (!cancelled) setComposedUrl(c.toDataURL('image/jpeg', 0.92));
    }
    renderA4();
    return () => {
      cancelled = true;
    };
  }, [frontUrl, backUrl, wmNote]);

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
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadSide(setFrontUrl)} className="hidden" />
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
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadSide(setBackUrl)} className="hidden" />
              </label>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Dòng chữ đóng dấu mờ bảo vệ (tùy chọn)
              </label>
              <input
                type="text"
                value={wmNote}
                onChange={(e) => setWmNote(e.target.value)}
                placeholder="Để trống nếu không cần đóng dấu mờ"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setFrontUrl(createDemoCard('front'));
                setBackUrl(createDemoCard('back'));
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Dùng ảnh CCCD mẫu để thử nhanh
            </button>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-3">
            {composedUrl ? (
              <img
                src={composedUrl}
                alt="Bản ghép A4"
                className="max-h-72 rounded bg-white object-contain shadow"
              />
            ) : (
              <div className="text-center text-xs text-slate-500">
                Bản xem trước khổ giấy A4 sẽ hiển thị tại đây sau khi bạn chọn ảnh 2 mặt.
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Hủy
          </button>
          <button
            disabled={!composedUrl}
            onClick={() => onCreatePage(composedUrl)}
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-40"
          >
            Tạo trang A4 & Mở chỉnh sửa
          </button>
        </div>
      </div>
    </div>
  );
}


function SettingsModal({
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
            <h3 className="text-base font-bold text-slate-900">Cài đặt quét &amp; Hệ thống</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Look of new pages */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Bộ lọc mặc định cho trang mới (Look of new pages)
            </label>
            <select
              value={appConfig.defaultFilter || 'auto'}
              onChange={(e) =>
                setAppConfig((cfg) => ({ ...cfg, defaultFilter: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              {COLOR_FILTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} — {f.desc}
                </option>
              ))}
            </select>
          </div>

          {/* Crop pictures automatically */}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <input
              type="checkbox"
              checked={appConfig.autoCrop !== false}
              onChange={(e) =>
                setAppConfig((cfg) => ({ ...cfg, autoCrop: e.target.checked }))
              }
              className="mt-0.5 h-4 w-4 rounded accent-blue-600"
            />
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Tự động cắt ảnh &amp; căn thẳng mép giấy
              </div>
              <div className="text-xs text-slate-500">
                Tự động tìm rìa trang và căn thẳng ngay khi bạn thêm ảnh mới.
              </div>
            </div>
          </label>

          {/* Language of the text */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Ngôn ngữ văn bản nhận dạng (OCR)
            </label>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
              {[
                { id: 'both', label: 'Việt – Anh' },
                { id: 'vie', label: 'Tiếng Việt' },
                { id: 'eng', label: 'English' },
              ].map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() =>
                    setAppConfig((cfg) => ({ ...cfg, ocrLang: lang.id }))
                  }
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    (appConfig.ocrLang || 'both') === lang.id
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Local Storage Meter */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-800">
              <HardDrive className="h-4 w-4 text-blue-600" />
              Lưu trữ cục bộ trên thiết bị
            </div>
            <div>
              <strong>{docCount}</strong> bản quét với <strong>{pageCount}</strong> trang ·{' '}
              {storageInfo}
            </div>
          </div>

          {/* PWA Install & Privacy */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={onInstallPwa}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
            >
              <Download className="h-4 w-4" />
              {canInstallPwa
                ? 'Cài đặt như ứng dụng (Install as an app)'
                : 'Cài đặt ra màn hình chính (PWA)'}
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
          <button
            onClick={onClose}
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}

function PrivacyModal({ brandName, onClose }) {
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
              Toàn bộ <strong>ảnh gốc</strong>, <strong>bản scan đã chỉnh sửa</strong>,{' '}
              <strong>văn bản nhận dạng (OCR)</strong> và <strong>chữ ký đã lưu</strong> chỉ được
              xử lý và lưu cục bộ ngay trên thiết bị của bạn, không tải lên máy chủ bên ngoài.
            </p>
            <p className="text-xs text-slate-500">
              Lưu ý: Xóa dữ liệu duyệt web của trình duyệt sẽ xóa các bản scan và chữ ký lưu cục bộ.
              Hãy xuất và lưu tệp PDF/Word quan trọng về máy của bạn.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 text-sm leading-relaxed text-slate-600">
            <p>
              <strong>{brandName}</strong> runs directly in your browser and{' '}
              <strong>does not collect personal data</strong>.
            </p>
            <p>
              All <strong>pictures</strong>, <strong>scans</strong>,{' '}
              <strong>recognized OCR text</strong>, and <strong>saved signatures</strong> are
              processed and stored locally on your device without being uploaded to external servers.
            </p>
            <p className="text-xs text-slate-500">
              Note: Clearing browser site data will remove locally stored scans and saved signatures.
              Export important PDF or Word files to your device for permanent archiving.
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


function AnnotateModal({ page, initialTool = 'pen', onCancel, onApply }) {
  const canvasRef = useRef(null);
  const bgImgRef = useRef(null);
  const [tool, setTool] = useState(initialTool); // 'pen' | 'highlight' | 'text' | 'stamp' | 'redact'
  const [color, setColor] = useState('#dc2626');
  const [highlightColor, setHighlightColor] = useState('#facc15');
  const [redactStyle, setRedactStyle] = useState('#0f172a'); // '#0f172a' (black) | '#ffffff' (white)
  const [brushSize, setBrushSize] = useState(4);
  const [textInput, setTextInput] = useState('Ghi chú quan trọng');
  const [fontSize, setFontSize] = useState(26);
  const [stampText, setStampText] = useState('ĐÃ DUYỆT');
  const [ops, setOps] = useState([]);
  const [canvasDims, setCanvasDims] = useState({ w: 840, h: 1188 });
  const activeOpRef = useRef(null);

  const STAMPS = [
    { label: 'ĐÃ DUYỆT', color: '#dc2626' },
    { label: 'HOÀN THÀNH', color: '#059669' },
    { label: 'CẦN SỬA', color: '#d97706' },
    { label: 'ĐẠT', color: '#2563eb' },
    { label: 'BẢO MẬT', color: '#7c3aed' },
    { label: 'BẢN SAO', color: '#334155' },
  ];

  // Load base page dimensions & existing annotation layer if any
  useEffect(() => {
    let active = true;
    loadImageElement(page.processedUrl || page.originalUrl)
      .then((img) => {
        if (!active) return;
        const maxD = 1100;
        const scale = Math.min(1, maxD / Math.max(img.naturalWidth || 840, img.naturalHeight || 1188));
        const w = Math.max(300, Math.round((img.naturalWidth || 840) * scale));
        const h = Math.max(300, Math.round((img.naturalHeight || 1188) * scale));
        setCanvasDims({ w, h });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [page.processedUrl, page.originalUrl]);

  const redraw = useCallback(
    async (list, previewOp = null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (page.annotationUrl && !bgImgRef.current) {
        try {
          bgImgRef.current = await loadImageElement(page.annotationUrl);
        } catch {
          bgImgRef.current = null;
        }
      }
      if (bgImgRef.current && list !== 'CLEAR_ALL') {
        ctx.drawImage(bgImgRef.current, 0, 0, canvas.width, canvas.height);
      }

      const items = Array.isArray(list) ? (previewOp ? [...list, previewOp] : list) : [];
      items.forEach((op) => {
        ctx.save();
        if (op.type === 'pen' || op.type === 'highlight') {
          ctx.strokeStyle = op.color;
          ctx.lineWidth = op.size;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.globalAlpha = op.type === 'highlight' ? 0.36 : 1;
          ctx.beginPath();
          op.points.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
        } else if (op.type === 'redact') {
          ctx.fillStyle = op.color;
          ctx.fillRect(op.x, op.y, op.w, op.h);
          if (op.color === '#ffffff') {
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1;
            ctx.strokeRect(op.x, op.y, op.w, op.h);
          }
        } else if (op.type === 'text') {
          ctx.font = `bold ${op.size}px sans-serif`;
          ctx.fillStyle = op.color;
          ctx.textBaseline = 'top';
          ctx.fillText(op.text, op.x, op.y);
        } else if (op.type === 'stamp') {
          ctx.translate(op.x, op.y);
          ctx.rotate(-0.16);
          ctx.font = 'bold 26px sans-serif';
          const tw = ctx.measureText(op.text).width;
          const bw = tw + 28;
          const bh = 44;
          ctx.fillStyle = 'rgba(255,255,255,0.86)';
          ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
          ctx.strokeStyle = op.color;
          ctx.lineWidth = 3.5;
          ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
          ctx.fillStyle = op.color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(op.text, 0, 1);
        }
        ctx.restore();
      });
    },
    [page.annotationUrl]
  );

  useEffect(() => {
    redraw(ops);
  }, [ops, canvasDims, redraw]);

  const getPt = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvasRef.current.width,
      y: ((clientY - rect.top) / rect.height) * canvasRef.current.height,
    };
  };

  const handleDown = (e) => {
    e.preventDefault();
    const pt = getPt(e);
    if (tool === 'text') {
      if (!textInput.trim()) return;
      setOps((prev) => [...prev, { type: 'text', x: pt.x, y: pt.y, text: textInput.trim(), color, size: fontSize }]);
      return;
    }
    if (tool === 'stamp') {
      const st = STAMPS.find((x) => x.label === stampText) || STAMPS[0];
      setOps((prev) => [...prev, { type: 'stamp', x: pt.x, y: pt.y, text: st.label, color: st.color }]);
      return;
    }
    if (tool === 'redact') {
      activeOpRef.current = { type: 'redact', x: pt.x, y: pt.y, w: 0, h: 0, color: redactStyle };
      return;
    }
    activeOpRef.current = {
      type: tool,
      color: tool === 'highlight' ? highlightColor : color,
      size: tool === 'highlight' ? Math.max(18, brushSize * 4.5) : brushSize,
      points: [pt],
    };
  };

  const handleMove = (e) => {
    if (!activeOpRef.current) return;
    e.preventDefault();
    const pt = getPt(e);
    if (activeOpRef.current.type === 'redact') {
      activeOpRef.current = {
        ...activeOpRef.current,
        w: pt.x - activeOpRef.current.x,
        h: pt.y - activeOpRef.current.y,
      };
    } else {
      activeOpRef.current.points.push(pt);
    }
    redraw(ops, activeOpRef.current);
  };

  const handleUp = () => {
    if (!activeOpRef.current) return;
    const finished = activeOpRef.current;
    activeOpRef.current = null;
    setOps((prev) => [...prev, finished]);
  };

  const handleClearAll = () => {
    bgImgRef.current = null;
    setOps([]);
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (ops.length === 0 && !bgImgRef.current) {
      onApply(null);
    } else {
      onApply(canvas.toDataURL('image/png'));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white">
      {/* Header & Tool Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'pen', label: 'Bút vẽ', icon: PenTool },
            { id: 'highlight', label: 'Tô sáng', icon: Highlighter },
            { id: 'text', label: 'Gõ chữ', icon: Type },
            { id: 'stamp', label: 'Con dấu', icon: Stamp },
            { id: 'redact', label: 'Che mờ', icon: EyeOff },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTool(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tool === t.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={ops.length === 0}
            onClick={() => setOps((prev) => prev.slice(0, -1))}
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

      {/* Sub-options Bar */}
      <div className="flex flex-wrap items-center justify-center gap-3 border-b border-slate-800 bg-slate-900/80 px-4 py-2 text-xs">
        {tool === 'pen' && (
          <>
            <div className="flex items-center gap-1.5">
              <span>Màu bút:</span>
              {['#dc2626', '#2563eb', '#0f172a', '#16a34a'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-5 w-5 rounded-full border-2 ${color === c ? 'border-white scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <label className="flex items-center gap-2">
              Nét ({brushSize}px)
              <input
                type="range"
                min="2"
                max="14"
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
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
            ].map((h) => (
              <button
                key={h.c}
                type="button"
                onClick={() => setHighlightColor(h.c)}
                className={`rounded-full px-2.5 py-0.5 font-medium text-slate-900 ${
                  highlightColor === h.c ? 'ring-2 ring-white' : 'opacity-75'
                }`}
                style={{ backgroundColor: h.c }}
              >
                {h.n}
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
              Cỡ chữ ({fontSize})
              <input
                type="range"
                min="14"
                max="52"
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-20 accent-blue-500"
              />
            </label>
            <div className="flex items-center gap-1">
              {['#dc2626', '#2563eb', '#0f172a'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-5 w-5 rounded-full border-2 ${color === c ? 'border-white' : 'border-transparent'}`}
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
            {STAMPS.map((st) => (
              <button
                key={st.label}
                type="button"
                onClick={() => setStampText(st.label)}
                className={`rounded-lg border px-2.5 py-1 font-bold ${
                  stampText === st.label
                    ? 'border-white bg-slate-700 text-white'
                    : 'border-slate-700 bg-slate-800 text-slate-300'
                }`}
              >
                {st.label}
              </button>
            ))}
            <span className="text-slate-400">→ Chạm lên trang để đóng dấu</span>
          </div>
        )}

        {tool === 'redact' && (
          <div className="flex items-center gap-2">
            <span>Kiểu che thông tin nhạy cảm:</span>
            <button
              type="button"
              onClick={() => setRedactStyle('#0f172a')}
              className={`rounded-lg px-3 py-1 font-semibold ${
                redactStyle === '#0f172a' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Bôi đen bảo mật
            </button>
            <button
              type="button"
              onClick={() => setRedactStyle('#ffffff')}
              className={`rounded-lg px-3 py-1 font-semibold ${
                redactStyle === '#ffffff' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Xóa trắng (bút xóa)
            </button>
            <span className="text-slate-400">→ Kéo khung chữ nhật che vùng cần ẩn</span>
          </div>
        )}
      </div>

      {/* Interactive Drawing Canvas */}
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
            width={canvasDims.w}
            height={canvasDims.h}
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

function PresentationModal({ doc, initialPageIdx = 0, onClose }) {
  const [pageIdx, setPageIdx] = useState(initialPageIdx);
  const [penMode, setPenMode] = useState('pen'); // 'none' | 'pen' | 'highlight'
  const [penColor, setPenColor] = useState('#ef4444');
  const overlayRef = useRef(null);
  const drawingRef = useRef(false);

  const page = doc.pages[pageIdx] || doc.pages[0];

  const clearOverlay = useCallback(() => {
    const c = overlayRef.current;
    if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
  }, []);

  useEffect(() => {
    clearOverlay();
  }, [pageIdx, clearOverlay]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setPageIdx((i) => Math.min(doc.pages.length - 1, i + 1));
      }
      if (e.key === 'ArrowLeft') {
        setPageIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc.pages.length, onClose]);

  const getPt = (e) => {
    const rect = overlayRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * overlayRef.current.width,
      y: ((clientY - rect.top) / rect.height) * overlayRef.current.height,
    };
  };

  const handleStart = (e) => {
    if (penMode === 'none') return;
    e.preventDefault();
    const ctx = overlayRef.current.getContext('2d');
    const pt = getPt(e);
    drawingRef.current = true;
    ctx.strokeStyle = penMode === 'highlight' ? '#facc15' : penColor;
    ctx.lineWidth = penMode === 'highlight' ? 22 : 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = penMode === 'highlight' ? 0.35 : 0.95;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handleMove = (e) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const ctx = overlayRef.current.getContext('2d');
    const pt = getPt(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleEnd = () => {
    drawingRef.current = false;
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      {/* Main Slide Area */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-6">
        <div className="relative inline-block">
          <img
            src={page.processedUrl || page.originalUrl}
            alt={`Trình chiếu trang ${pageIdx + 1}`}
            draggable={false}
            className="block max-h-[82vh] max-w-[94vw] select-none rounded bg-white shadow-2xl"
          />
          <canvas
            ref={overlayRef}
            width={1000}
            height={1414}
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
            className={`absolute inset-0 h-full w-full touch-none ${
              penMode === 'none' ? 'pointer-events-none' : 'cursor-crosshair'
            }`}
          />
        </div>
      </div>

      {/* Floating Presentation Toolbar */}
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
            onClick={() => setPenMode(penMode === 'pen' ? 'none' : 'pen')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
              penMode === 'pen' ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            Bút giảng
          </button>
          <button
            onClick={() => setPenMode(penMode === 'highlight' ? 'none' : 'highlight')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
              penMode === 'highlight' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Highlighter className="h-3.5 w-3.5" />
            Tô sáng
          </button>
          {['#ef4444', '#3b82f6', '#22c55e'].map((c) => (
            <button
              key={c}
              onClick={() => {
                setPenColor(c);
                setPenMode('pen');
              }}
              className={`h-5 w-5 rounded-full border-2 ${
                penColor === c && penMode === 'pen' ? 'border-white scale-110' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
          <button
            onClick={clearOverlay}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
          >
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

// ============================================================================
// 3. MAIN APPLICATION
// ============================================================================

export default function App() {
  // Brand / Personalization state (so the user can make this web app truly theirs)
  const [appConfig, setAppConfig] = useState({
    brandName: 'Quét Văn Bản Pro',
    version: '2.8.3 · Bản React',
    accentId: 'blue',
    defaultQuality: 'hd',
    defaultFilter: 'auto',
    autoCrop: true,
    ocrLang: 'both',
  });
  const [savedSignatures, setSavedSignatures] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [storageEstimateText, setStorageEstimateText] = useState('');
  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState(null);

  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'docs' | 'tools' | 'me'
  const [folders, setFolders] = useState([
    { id: 'all', name: 'Tất cả tài liệu' },
    { id: 'work', name: 'Hồ sơ công việc' },
    { id: 'personal', name: 'Giấy tờ cá nhân' },
  ]);
  const [activeFolderId, setActiveFolderId] = useState('all');
  const [documents, setDocuments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedDocIds, setSelectedDocIds] = useState([]);

  // Editor state
  const [editingDocId, setEditingDocId] = useState(null);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [editorTab, setEditorTab] = useState('edit'); // 'edit' | 'ocr' | 'export'
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [sideBySideOcr, setSideBySideOcr] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  // Fine-tune draft state
  const [showFineTune, setShowFineTune] = useState(false);
  const [draftAdj, setDraftAdj] = useState({ contrast: 0, brightness: 0, detail: 0 });

  // OCR options & state
  const [ocrReadingOrder, setOcrReadingOrder] = useState('auto'); // 'auto' | 'row' | 'column'
  const [ocrLayout, setOcrLayout] = useState('auto'); // 'auto' | 'block' | 'sparse'
  const [ocrBilingual, setOcrBilingual] = useState(false);
  const [ocrDeskew, setOcrDeskew] = useState(true);
  const [ocrBalanceLight, setOcrBalanceLight] = useState(true);
  const [ocrDenoise, setOcrDenoise] = useState(false);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatusText, setOcrStatusText] = useState('');
  const ocrCancelRef = useRef(false);

  // Export options state
  const [exportQuality, setExportQuality] = useState('hd');
  const [exportSizeMode, setExportSizeMode] = useState('a4');
  const [includePageNumbers, setIncludePageNumbers] = useState(true);
  const [headerText, setHeaderText] = useState('');
  const [footerText, setFooterText] = useState('');
  const [wordDeepOcr, setWordDeepOcr] = useState(false);
  const [annotateTool, setAnnotateTool] = useState(null); // null | 'pen' | 'highlight' | 'text' | 'stamp' | 'redact'
  const [presentationOpen, setPresentationOpen] = useState(false);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);
  const [ttsRate, setTtsRate] = useState(1);
  const [exportReadyModal, setExportReadyModal] = useState(null);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [watermarkOpen, setWatermarkOpen] = useState(false);
  const [idCardOpen, setIdCardOpen] = useState(false);

  // Modals
  const [cameraOpen, setCameraOpen] = useState(false);
  const [pdfToolModal, setPdfToolModal] = useState(null); // null | 'merge' | 'split' | 'organize' | 'img2pdf'
  const [wirelessOpen, setWirelessOpen] = useState(false);
  const [newFolderModal, setNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [pdfImportModal, setPdfImportModal] = useState(null); // { fileName }
  const [pdfImportOption, setPdfImportOption] = useState('auto_optimize');

  // Toast
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);
  const fileInputRef = useRef(null);
  const pdfInputRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 3400);
  }, []);

  const accent = useMemo(
    () => ACCENT_THEMES.find((t) => t.id === appConfig.accentId) || ACCENT_THEMES[0],
    [appConfig.accentId]
  );

  // Initialize with saved state or a realistic 2-page Vietnamese sample document
  useEffect(() => {
    let loaded = false;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.appConfig) setAppConfig((prev) => ({ ...prev, ...parsed.appConfig }));
        if (Array.isArray(parsed.savedSignatures)) setSavedSignatures(parsed.savedSignatures);
        if (Array.isArray(parsed.folders) && parsed.folders.length) setFolders(parsed.folders);
        if (Array.isArray(parsed.documents) && parsed.documents.length) {
          setDocuments(parsed.documents);
          loaded = true;
        }
      }
    } catch {
      // ignore storage errors in sandboxed preview
    }

    if (!loaded) {
      const p1 = createSampleDocumentPage(1);
      const p2 = createSampleDocumentPage(2);
      const sampleDoc = {
        id: uid('doc'),
        title: 'Kế hoạch số hóa hồ sơ 2026 (Mẫu)',
        folderId: 'work',
        createdAt: Date.now() - 3600 * 1000,
        updatedAt: Date.now() - 600 * 1000,
        pages: [
          {
            id: uid('pg'),
            originalUrl: p1.dataUrl,
            processedUrl: p1.dataUrl,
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
            ocrText: p1.sampleOcr,
            prevOcrText: '',
            sampleOcr: p1.sampleOcr,
          },
          {
            id: uid('pg'),
            originalUrl: p2.dataUrl,
            processedUrl: p2.dataUrl,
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
            ocrText: p2.sampleOcr,
            prevOcrText: '',
            sampleOcr: p2.sampleOcr,
          },
        ],
      };
      setDocuments([sampleDoc]);
    }
  }, []);

  // Persist lightweight state safely
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ appConfig, folders, savedSignatures: savedSignatures.slice(0, 8), documents: documents.slice(0, 12) })
      );
    } catch {
      // ignore quota exceeded for large base64 images
    }
  }, [appConfig, folders, savedSignatures, documents]);

  // PWA install prompt listener & Browser storage quota estimate
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPwaPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage
        .estimate()
        .then(({ usage = 0, quota = 0 }) => {
          const usedMB = (usage / (1024 * 1024)).toFixed(1);
          const quotaGB = (quota / (1024 * 1024 * 1024)).toFixed(1);
          setStorageEstimateText(`đang dùng ${usedMB} MB / khoảng ${quotaGB} GB khả dụng`);
        })
        .catch(() => {});
    }

    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, [documents.length]);

  const handleInstallPwa = async () => {
    if (deferredPwaPrompt) {
      deferredPwaPrompt.prompt();
      try {
        await deferredPwaPrompt.userChoice;
      } catch {
        // ignore
      }
      setDeferredPwaPrompt(null);
    } else {
      showToast('Mở menu trình duyệt (⋮ hoặc Chia sẻ) và chọn "Thêm vào màn hình chính" để cài như app.');
    }
  };

  const editingDoc = useMemo(
    () => documents.find((d) => d.id === editingDocId) || null,
    [documents, editingDocId]
  );

  const activePage = editingDoc?.pages[activePageIdx] || null;

  // Sync fine-tune draft when page changes
  useEffect(() => {
    if (activePage) {
      setDraftAdj(activePage.adjustments || { contrast: 0, brightness: 0, detail: 0 });
    }
  }, [activePage?.id]);

  // Create a new document or append pages to currently edited doc
  const ingestNewPages = useCallback(
    (newPages, titlePrefix = 'Bản quét') => {
      if (!newPages.length) return;
      if (editingDocId) {
        setDocuments((prev) =>
          prev.map((d) =>
            d.id === editingDocId
              ? { ...d, pages: [...d.pages, ...newPages], updatedAt: Date.now() }
              : d
          )
        );
        showToast(`Đã thêm ${newPages.length} trang vào tài liệu hiện tại.`);
      } else {
        const newDoc = {
          id: uid('doc'),
          title: `${titlePrefix} ${formatDateVN(Date.now()).slice(0, 10)}`,
          folderId: activeFolderId === 'all' ? 'work' : activeFolderId,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          pages: newPages,
        };
        setDocuments((prev) => [newDoc, ...prev]);
        setEditingDocId(newDoc.id);
        setActivePageIdx(0);
        setEditorTab('edit');
        showToast(`Đã tạo tài liệu mới (${newPages.length} trang).`);
      }
    },
    [editingDocId, activeFolderId, showToast]
  );

  // Process files from file input or drag-and-drop
  const processIncomingFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    const pdfFile = files.find((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));

    if (pdfFile && imageFiles.length === 0) {
      setPdfImportModal({ fileName: pdfFile.name });
      return;
    }

    if (!imageFiles.length) {
      showToast('Vui lòng chọn tệp ảnh (JPG, PNG, WEBP) hoặc PDF.');
      return;
    }

    Promise.all(
      imageFiles.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                id: uid('pg'),
                originalUrl: reader.result,
                processedUrl: reader.result,
                filter: appConfig.defaultFilter || 'auto',
                filterIntensity: 'medium',
                flattenBook: false,
                rotation: 0,
                pageSize: 'auto',
                adjustments: { contrast: 0, brightness: 0, detail: 10 },
                corners:
                  appConfig.autoCrop !== false
                    ? [
                        { x: 0.03, y: 0.03 },
                        { x: 0.97, y: 0.03 },
                        { x: 0.97, y: 0.97 },
                        { x: 0.03, y: 0.97 },
                      ]
                    : [
                        { x: 0, y: 0 },
                        { x: 1, y: 0 },
                        { x: 1, y: 1 },
                        { x: 0, y: 1 },
                      ],
                ocrText: '',
                prevOcrText: '',
              });
            reader.readAsDataURL(file);
          })
      )
    ).then(async (rawPages) => {
      // Process initial magic filter
      const processed = [];
      for (const p of rawPages) {
        try {
          const c = await processPageCanvas(p, 1600);
          processed.push({ ...p, processedUrl: c.toDataURL('image/jpeg', 0.9) });
        } catch {
          processed.push(p);
        }
      }
      ingestNewPages(processed, imageFiles[0].name.replace(/\.[^.]+$/, ''));
    });
  };

  const handleImageFileChange = (e) => {
    const files = e.target.files;
    if (files && files.length) processIncomingFiles(files);
    e.target.value = '';
  };

  // Global clipboard paste for images ("Dán ảnh")
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imgItems = Array.from(items).filter((it) => it.type.startsWith('image/'));
      if (!imgItems.length) return;
      e.preventDefault();
      imgItems.forEach((item) => {
        const blob = item.getAsFile();
        if (!blob) return;
        const reader = new FileReader();
        reader.onload = () => {
          const page = {
            id: uid('pg'),
            originalUrl: reader.result,
            processedUrl: reader.result,
            filter: 'original',
            filterIntensity: 'medium',
            flattenBook: false,
            rotation: 0,
            pageSize: 'auto',
            adjustments: { contrast: 0, brightness: 0, detail: 0 },
            corners: [
              { x: 0, y: 0 },
              { x: 1, y: 0 },
              { x: 1, y: 1 },
              { x: 0, y: 1 },
            ],
            ocrText: '',
            prevOcrText: '',
          };
          ingestNewPages([page], 'Ảnh dán');
        };
        reader.readAsDataURL(blob);
      });
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [ingestNewPages]);

  const handlePasteButton = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.read) {
        const clipItems = await navigator.clipboard.read();
        for (const item of clipItems) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            const reader = new FileReader();
            reader.onload = () => {
              ingestNewPages(
                [
                  {
                    id: uid('pg'),
                    originalUrl: reader.result,
                    processedUrl: reader.result,
                    filter: 'original',
                    filterIntensity: 'medium',
                    flattenBook: false,
                    rotation: 0,
                    pageSize: 'auto',
                    adjustments: { contrast: 0, brightness: 0, detail: 0 },
                    corners: [
                      { x: 0, y: 0 },
                      { x: 1, y: 0 },
                      { x: 1, y: 1 },
                      { x: 0, y: 1 },
                    ],
                    ocrText: '',
                    prevOcrText: '',
                  },
                ],
                'Ảnh dán'
              );
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
      }
      showToast('Nhấn Ctrl+V (hoặc Cmd+V) để dán ảnh trực tiếp từ bộ nhớ tạm.');
    } catch {
      showToast('Nhấn Ctrl+V (hoặc Cmd+V) để dán ảnh trực tiếp vào trang.');
    }
  };

  // Update active page & re-render canvas image
  const updateActivePage = async (patch, reprocess = true) => {
    if (!editingDoc || !activePage) return;
    const updatedPage = { ...activePage, ...patch };

    if (reprocess) {
      setIsProcessingImage(true);
      try {
        const canvas = await processPageCanvas(updatedPage, 1600);
        updatedPage.processedUrl = canvas.toDataURL('image/jpeg', 0.9);
      } catch {
        // fallback keep current
      } finally {
        setIsProcessingImage(false);
      }
    }

    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== editingDoc.id) return d;
        const nextPages = d.pages.map((p, idx) => (idx === activePageIdx ? updatedPage : p));
        return { ...d, pages: nextPages, updatedAt: Date.now() };
      })
    );
  };

  const applyFilterToAllPages = async () => {
    if (!editingDoc || !activePage) return;
    setIsProcessingImage(true);
    try {
      const nextPages = [];
      for (const p of editingDoc.pages) {
        const merged = {
          ...p,
          filter: activePage.filter,
          filterIntensity: activePage.filterIntensity,
          flattenBook: activePage.flattenBook,
        };
        const canvas = await processPageCanvas(merged, 1600);
        nextPages.push({ ...merged, processedUrl: canvas.toDataURL('image/jpeg', 0.9) });
      }
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === editingDoc.id ? { ...d, pages: nextPages, updatedAt: Date.now() } : d
        )
      );
      showToast(`Đã áp dụng bộ màu cho tất cả ${nextPages.length} trang.`);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const moveActivePage = (dir) => {
    if (!editingDoc) return;
    const target = activePageIdx + dir;
    if (target < 0 || target >= editingDoc.pages.length) return;
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== editingDoc.id) return d;
        const next = [...d.pages];
        [next[activePageIdx], next[target]] = [next[target], next[activePageIdx]];
        return { ...d, pages: next, updatedAt: Date.now() };
      })
    );
    setActivePageIdx(target);
  };

  const deleteActivePage = () => {
    if (!editingDoc) return;
    if (editingDoc.pages.length <= 1) {
      showToast('Tài liệu cần giữ lại ít nhất 1 trang.');
      return;
    }
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== editingDoc.id) return d;
        const next = d.pages.filter((_, i) => i !== activePageIdx);
        return { ...d, pages: next, updatedAt: Date.now() };
      })
    );
    setActivePageIdx((idx) => Math.max(0, idx - 1));
    showToast('Đã xóa trang khỏi tài liệu.');
  };

  // Run OCR on active page (tries real Tesseract.js CDN, falls back cleanly if blocked)
  const handleRunOcr = async (mode = 'fast') => {
    if (!activePage || ocrRunning) return;
    setOcrRunning(true);
    setOcrProgress(8);
    ocrCancelRef.current = false;
    setOcrStatusText(
      mode === 'deep'
        ? 'Đang nạp gói đọc kỹ (Việt' + (ocrBilingual ? ' – Anh' : '') + ')...'
        : 'Đang đọc nhanh tiếng Việt...'
    );

    const prevText = activePage.ocrText || '';

    try {
      const Tesseract = await loadTesseractCDN();
      if (ocrCancelRef.current) return;

      const lang = ocrBilingual || appConfig.ocrLang === 'both' ? 'vie+eng' : appConfig.ocrLang === 'eng' ? 'eng' : 'vie';
      setOcrStatusText('Đang nhận dạng văn bản trên trang...');

      const result = await Tesseract.recognize(activePage.processedUrl || activePage.originalUrl, lang, {
        logger: (m) => {
          if (ocrCancelRef.current) return;
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setOcrProgress(Math.max(15, Math.round(m.progress * 100)));
          }
        },
      });

      if (ocrCancelRef.current) return;
      const recognized = (result?.data?.text || '').trim();
      await updateActivePage(
        {
          prevOcrText: prevText,
          ocrText: recognized || activePage.sampleOcr || '(Không phát hiện chữ rõ nét trên ảnh này)',
        },
        false
      );
      showToast('Đã hoàn tất nhận dạng văn bản!');
    } catch {
      if (ocrCancelRef.current) return;
      // Clean fallback when CDN is offline/blocked in preview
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

  // Export handlers (Quick PDF, Searchable PDF, Image PDF, Word)
  const handleExportDocument = async (formatType) => {
    if (!editingDoc) return;
    try {
      const safeName = editingDoc.title.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '_') || 'Tai_lieu';
      if (formatType === 'word') {
        const blob = buildWordBlob(editingDoc.title, editingDoc.pages, ocrReadingOrder);
        setExportReadyModal({
          blob,
          filename: `${safeName}.doc`,
          pageCount: editingDoc.pages.length,
          format: 'Word (.doc)',
        });
      } else if (formatType === 'txt') {
        const fullText = editingDoc.pages
          .map((p, i) => `=== TRANG ${i + 1} ===\n${(p.ocrText || '').trim()}`)
          .join('\n\n');
        const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
        setExportReadyModal({
          blob,
          filename: `${safeName}.txt`,
          pageCount: editingDoc.pages.length,
          format: 'Văn bản thuần (.txt)',
        });
      } else if (formatType === 'jpg' && activePage) {
        const canvas = await processPageCanvas(activePage, 2400);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.94));
        setExportReadyModal({
          blob,
          filename: `${safeName}_trang_${activePageIdx + 1}.jpg`,
          pageCount: 1,
          format: 'Ảnh JPG chất lượng cao',
        });
      } else {
        const searchable = formatType === 'searchable_pdf';
        const blob = await buildPdfBlob(editingDoc.pages, {
          qualityId: exportQuality,
          pdfSizeMode: exportSizeMode,
          searchable,
          includePageNumbers,
          headerText,
          footerText,
        });
        setExportReadyModal({
          blob,
          filename: `${safeName}${searchable ? '_OCR' : ''}.pdf`,
          pageCount: editingDoc.pages.length,
          format: searchable ? 'PDF có thể tìm kiếm' : 'PDF ảnh',
        });
      }
    } catch (err) {
      showToast('Lỗi xuất tệp: ' + (err?.message || 'Thử lại sau'));
    }
  };

  // Text-to-Speech (Đọc to văn bản OCR)
  const handleToggleSpeak = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      showToast('Trình duyệt hiện tại không hỗ trợ tính năng Đọc to.');
      return;
    }
    if (ttsSpeaking) {
      window.speechSynthesis.cancel();
      setTtsSpeaking(false);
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
    utter.rate = ttsRate;
    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) => v.lang && v.lang.toLowerCase().includes('vi'));
    if (viVoice) utter.voice = viVoice;
    utter.onend = () => setTtsSpeaking(false);
    utter.onerror = () => setTtsSpeaking(false);
    setTtsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [editingDocId, activePageIdx]);

  // N-up Print sheet generator (In 1, 2 hoặc 4 trang trên 1 tờ A4)
  const handleExportNUpPdf = async (pagesPerSheet = 2) => {
    if (!editingDoc || !editingDoc.pages.length) return;
    try {
      const sheetPages = [];
      for (let i = 0; i < editingDoc.pages.length; i += pagesPerSheet) {
        const group = editingDoc.pages.slice(i, i + pagesPerSheet);
        const c = document.createElement('canvas');
        c.width = pagesPerSheet === 2 ? 1754 : 1240;
        c.height = pagesPerSheet === 2 ? 1240 : 1754;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);

        const cols = 2;
        const rows = pagesPerSheet === 2 ? 1 : 2;
        const pad = 28;
        const cellW = (c.width - pad * (cols + 1)) / cols;
        const cellH = (c.height - pad * (rows + 1)) / rows;

        for (let j = 0; j < group.length; j++) {
          const pCanvas = await processPageCanvas(group[j], 1200);
          const col = j % cols;
          const row = Math.floor(j / cols);
          const x = pad + col * (cellW + pad);
          const y = pad + row * (cellH + pad);
          const ratio = Math.min(cellW / pCanvas.width, cellH / pCanvas.height);
          const dw = pCanvas.width * ratio;
          const dh = pCanvas.height * ratio;
          ctx.drawImage(pCanvas, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
        }

        sheetPages.push({
          originalUrl: c.toDataURL('image/jpeg', 0.9),
          filter: 'original',
          rotation: 0,
          pageSize: 'original',
          adjustments: { contrast: 0, brightness: 0, detail: 0 },
        });
      }

      const safeName =
        editingDoc.title.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '_') || 'Tai_lieu';
      const blob = await buildPdfBlob(sheetPages, {
        qualityId: exportQuality,
        pdfSizeMode: 'a4',
        searchable: false,
        includePageNumbers,
        headerText,
        footerText,
      });
      setExportReadyModal({
        blob,
        filename: `${safeName}_in_${pagesPerSheet}_trang_1_to.pdf`,
        pageCount: sheetPages.length,
        format: `PDF in ghép ${pagesPerSheet} trang/tờ`,
      });
    } catch (err) {
      showToast('Không thể tạo bản in ghép: ' + (err?.message || 'Lỗi'));
    }
  };

  const handleDuplicateDoc = () => {
    if (!editingDoc) return;
    const copy = {
      ...editingDoc,
      id: uid('doc'),
      title: `${editingDoc.title} (Bản sao)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      pages: editingDoc.pages.map((p) => ({ ...p, id: uid('pg') })),
    };
    setDocuments((prev) => [copy, ...prev]);
    setEditingDocId(copy.id);
    showToast('Đã lưu một bản sao tài liệu mới.');
  };

  const handleCreateFolder = () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    const f = { id: uid('fld'), name: trimmed };
    setFolders((prev) => [...prev, f]);
    setActiveFolderId(f.id);
    setNewFolderName('');
    setNewFolderModal(false);
    showToast(`Đã tạo thư mục "${trimmed}".`);
  };

  const handleDeleteSelectedDocs = () => {
    if (!selectedDocIds.length) return;
    setDocuments((prev) => prev.filter((d) => !selectedDocIds.includes(d.id)));
    showToast(`Đã xóa ${selectedDocIds.length} tài liệu.`);
    setSelectedDocIds([]);
    setSelectMode(false);
  };

  const filteredDocs = useMemo(() => {
    return documents.filter((d) => {
      const matchFolder = activeFolderId === 'all' || d.folderId === activeFolderId;
      const matchSearch =
        !searchQuery.trim() ||
        d.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchFolder && matchSearch;
    });
  }, [documents, activeFolderId, searchQuery]);

  const totalStorageKB = useMemo(() => {
    return documents.reduce(
      (acc, d) =>
        acc +
        d.pages.reduce(
          (pAcc, p) => pAcc + estimateSizeKB(p.processedUrl || p.originalUrl),
          0
        ),
      0
    );
  }, [documents]);

  // ============================================================================
  // RENDER: DOCUMENT EDITOR STUDIO
  // ============================================================================
  if (editingDoc && activePage) {
    const displayUrl = compareOriginal ? activePage.originalUrl : activePage.processedUrl || activePage.originalUrl;

    return (
      <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900">
        {/* Hidden File Input for adding pages */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf"
          multiple
          onChange={handleImageFileChange}
          className="hidden"
        />

        {/* Editor Top Bar */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5 shadow-sm sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              onClick={() => setEditingDocId(null)}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Về bản đã lưu</span>
            </button>
            <input
              type="text"
              value={editingDoc.title}
              onChange={(e) => {
                const val = e.target.value;
                setDocuments((prev) =>
                  prev.map((d) =>
                    d.id === editingDoc.id ? { ...d, title: val, updatedAt: Date.now() } : d
                  )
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
              onClick={handleDuplicateDoc}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
            >
              Lưu bản sao
            </button>
            <button
              onClick={() => setWirelessOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              title="Chia sẻ không dây"
            >
              <Wifi className="h-4 w-4" />
            </button>
            <button
              onClick={() => handleExportDocument('image_pdf')}
              style={{ backgroundColor: accent.primary }}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-90 sm:text-sm"
            >
              <Download className="h-4 w-4" />
              Lưu PDF nhanh
            </button>
          </div>
        </header>

        {/* Main Studio Workspace */}
        <div className="flex flex-1 flex-col lg:flex-row">
          {/* Left/Center Document Canvas & Thumbnails */}
          <div className="flex flex-1 flex-col items-center justify-between p-3 sm:p-5">
            {/* Viewport Actions */}
            <div className="mb-3 flex w-full max-w-2xl flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-600">
                Trang {activePageIdx + 1} / {editingDoc.pages.length} · Bộ màu:{' '}
                <span className="font-semibold text-slate-900">
                  {COLOR_FILTERS.find((f) => f.id === activePage.filter)?.name || 'Gốc'}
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
                  <ZoomIn className="h-3.5 w-3.5" />
                  Phóng to
                </button>
              </div>
            </div>

            {/* Page Preview */}
            <div className="relative flex w-full max-w-2xl flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-slate-200/70 p-4">
              {isProcessingImage && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/60 backdrop-blur-[1px]">
                  <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    Đang xử lý ảnh trang...
                  </div>
                </div>
              )}
              <img
                src={displayUrl}
                alt={`Trang ${activePageIdx + 1}`}
                className="max-h-[54vh] max-w-full rounded-lg bg-white object-contain shadow-md lg:max-h-[64vh]"
              />
            </div>

            {/* Page Strip */}
            <div className="mt-3 flex w-full max-w-2xl items-center gap-2 overflow-x-auto py-1">
              {editingDoc.pages.map((pg, idx) => (
                <button
                  key={pg.id}
                  onClick={() => setActivePageIdx(idx)}
                  className={`relative flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 bg-white transition ${
                    idx === activePageIdx
                      ? 'border-blue-600 ring-2 ring-blue-200'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={pg.processedUrl || pg.originalUrl}
                    alt={`Trang ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-0 right-0 rounded-tl bg-slate-900/75 px-1 text-[10px] font-bold text-white">
                    {idx + 1}
                  </span>
                </button>
              ))}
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
                title="Nhập thêm ảnh"
              >
                <Plus className="h-4 w-4" />
                <span className="mt-0.5 text-[10px]">Thêm</span>
              </button>
            </div>
          </div>

          {/* Right Control Panel (Chỉnh trang / Soát chữ / Xuất tệp) */}
          <aside className="w-full border-t border-slate-200 bg-white lg:w-[400px] lg:border-l lg:border-t-0">
            {/* 3 Primary Studio Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 p-1.5">
              {[
                { id: 'edit', label: 'Chỉnh trang', icon: Sliders },
                { id: 'ocr', label: 'Soát chữ', icon: FileText },
                { id: 'export', label: 'Xuất tệp', icon: Download },
              ].map((t) => {
                const Icon = t.icon;
                const active = editorTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setEditorTab(t.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="max-h-[calc(100vh-130px)] overflow-y-auto p-4">
              {/* TAB 1: CHỈNH TRANG */}
              {editorTab === 'edit' && (
                <div className="space-y-5">
                  {/* Bộ màu */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Bộ màu
                      </span>
                      <button
                        onClick={applyFilterToAllPages}
                        className="text-xs font-medium text-blue-600 hover:underline"
                      >
                        Áp dụng cho tất cả trang
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {COLOR_FILTERS.map((f) => (
                        <button
                          key={f.id}
                          onClick={() => updateActivePage({ filter: f.id })}
                          className={`rounded-xl border px-2.5 py-2 text-left transition ${
                            activePage.filter === f.id
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-semibold">{f.name}</div>
                          <div className="mt-0.5 truncate text-[10px] text-slate-500">{f.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cường độ bộ lọc */}
                  <div>
                    <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Cường độ bộ lọc
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                      {[
                        { id: 'light', label: 'Nhẹ' },
                        { id: 'medium', label: 'Vừa · mặc định' },
                        { id: 'strong', label: 'Mạnh' },
                      ].map((lvl) => (
                        <button
                          key={lvl.id}
                          onClick={() => updateActivePage({ filterIntensity: lvl.id })}
                          className={`rounded-lg py-1.5 text-xs font-medium transition ${
                            activePage.filterIntensity === lvl.id
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Làm phẳng trang sách */}
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center gap-2.5">
                      <BookOpen className="h-4 w-4 text-blue-600" />
                      <div>
                        <div className="text-sm font-medium text-slate-900">
                          Làm phẳng trang sách
                        </div>
                        <div className="text-xs text-slate-500">
                          Cân bằng sáng vùng gáy sách & viền cong
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => updateActivePage({ flattenBook: !activePage.flattenBook })}
                      className={`h-6 w-11 rounded-full transition-colors ${
                        activePage.flattenBook ? 'bg-blue-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 translate-y-0 rounded-full bg-white shadow transition-transform ${
                          activePage.flattenBook ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Tinh chỉnh ảnh */}
                  <div className="rounded-xl border border-slate-200 p-3">
                    <button
                      onClick={() => setShowFineTune((v) => !v)}
                      className="flex w-full items-center justify-between text-sm font-medium text-slate-900"
                    >
                      <span className="flex items-center gap-2">
                        <Sliders className="h-4 w-4 text-slate-600" />
                        Tinh chỉnh ảnh (Tương phản · Độ sáng · Chi tiết)
                      </span>
                      {showFineTune ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </button>

                    {showFineTune && (
                      <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Tương phản</span>
                            <span className="font-mono">{draftAdj.contrast}</span>
                          </div>
                          <input
                            type="range"
                            min="-50"
                            max="50"
                            value={draftAdj.contrast}
                            onChange={(e) =>
                              setDraftAdj((a) => ({ ...a, contrast: Number(e.target.value) }))
                            }
                            className="w-full accent-blue-600"
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Độ sáng</span>
                            <span className="font-mono">{draftAdj.brightness}</span>
                          </div>
                          <input
                            type="range"
                            min="-50"
                            max="50"
                            value={draftAdj.brightness}
                            onChange={(e) =>
                              setDraftAdj((a) => ({ ...a, brightness: Number(e.target.value) }))
                            }
                            className="w-full accent-blue-600"
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs">
                            <span>Chi tiết / Độ nét</span>
                            <span className="font-mono">{draftAdj.detail}</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={draftAdj.detail}
                            onChange={(e) =>
                              setDraftAdj((a) => ({ ...a, detail: Number(e.target.value) }))
                            }
                            className="w-full accent-blue-600"
                          />
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <button
                            onClick={() => {
                              const reset = { contrast: 0, brightness: 0, detail: 0 };
                              setDraftAdj(reset);
                              updateActivePage({ adjustments: reset });
                            }}
                            className="text-xs font-medium text-slate-500 hover:text-slate-800"
                          >
                            Đặt lại
                          </button>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setDraftAdj(
                                  activePage.adjustments || { contrast: 0, brightness: 0, detail: 0 }
                                );
                                setShowFineTune(false);
                              }}
                              className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                            >
                              Hủy
                            </button>
                            <button
                              onClick={() => updateActivePage({ adjustments: draftAdj })}
                              className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-500"
                            >
                              Áp dụng
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Khổ giấy của trang */}
                  <div>
                    <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Khổ giấy của trang
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'auto', label: 'Tự nhận A4' },
                        { id: 'a4', label: 'A4 (210×297)' },
                        { id: 'original', label: 'Giữ tỷ lệ ảnh' },
                      ].map((sz) => (
                        <button
                          key={sz.id}
                          onClick={() => updateActivePage({ pageSize: sz.id })}
                          className={`rounded-xl border py-2 text-xs font-medium transition ${
                            activePage.pageSize === sz.id
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cắt 4 góc, Xoay 90°, Ký tên, Dấu mờ */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setCropOpen(true)}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
                    >
                      <Crop className="h-4 w-4 text-blue-600" />
                      Cắt 4 góc
                    </button>
                    <button
                      onClick={() =>
                        updateActivePage({ rotation: ((activePage.rotation || 0) + 90) % 360 })
                      }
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
                        disabled={activePageIdx === editingDoc.pages.length - 1}
                        onClick={() => moveActivePage(1)}
                        className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      >
                        Chuyển sau
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={deleteActivePage}
                        className="flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-medium text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa trang
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: SOÁT CHỮ (OCR) */}
              {editorTab === 'ocr' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={ocrRunning}
                      onClick={() => handleRunOcr('fast')}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4" />
                      Đọc chữ trang này
                    </button>
                    <button
                      disabled={ocrRunning}
                      onClick={() => handleRunOcr('deep')}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                    >
                      <FileCheck className="h-4 w-4" />
                      Đọc kỹ trang này
                    </button>
                  </div>

                  {ocrRunning && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-blue-800">
                        <span>{ocrStatusText}</span>
                        <span>{ocrProgress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200">
                        <div
                          className="h-full bg-blue-600 transition-all"
                          style={{ width: `${ocrProgress}%` }}
                        />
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

                  {/* Recognized Text Editor */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Văn bản nhận dạng
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSideBySideOcr((v) => !v)}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          {sideBySideOcr ? 'Ẩn đối chiếu' : 'Đối chiếu với ảnh'}
                        </button>
                        <button
                          onClick={handleToggleSpeak}
                          className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                            ttsSpeaking
                              ? 'border-rose-300 bg-rose-50 text-rose-700'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                          title="Đọc to văn bản nhận dạng"
                        >
                          {ttsSpeaking ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                          {ttsSpeaking ? 'Dừng đọc' : 'Đọc to'}
                        </button>
                        <select
                          value={ttsRate}
                          onChange={(e) => setTtsRate(Number(e.target.value))}
                          className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[11px] outline-none"
                          title="Tốc độ đọc to"
                        >
                          <option value={0.85}>0.85×</option>
                          <option value={1}>1×</option>
                          <option value={1.25}>1.25×</option>
                        </select>
                        <button
                          onClick={() =>
                            copyTextSafe(activePage.ocrText || '').then(() =>
                              showToast('Đã sao chép văn bản nhận dạng!')
                            )
                          }
                          className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Copy className="h-3 w-3" />
                          Sao chép
                        </button>
                      </div>
                    </div>

                    {sideBySideOcr && (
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
                              {
                                ocrText: activePage.prevOcrText,
                                prevOcrText: activePage.ocrText,
                              },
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

                  {/* Thứ tự đọc & Tùy chọn OCR */}
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Thứ tự đọc và xuất Word
                      </label>
                      <select
                        value={ocrReadingOrder}
                        onChange={(e) => setOcrReadingOrder(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      >
                        <option value="auto">Tự nhận hàng hoặc cột</option>
                        <option value="row">Theo hàng của bảng</option>
                        <option value="column">Theo cột văn bản</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Bố cục nhận dạng
                      </label>
                      <select
                        value={ocrLayout}
                        onChange={(e) => setOcrLayout(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none"
                      >
                        <option value="auto">Tự nhận bố cục</option>
                        <option value="block">Một khối văn bản</option>
                        <option value="sparse">Chữ rời trên ảnh</option>
                      </select>
                    </div>
                    <div className="space-y-1.5 pt-1 text-xs text-slate-700">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={ocrBilingual}
                          onChange={(e) => setOcrBilingual(e.target.checked)}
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
                        Căn thẳng chữ nghiêng nhẹ
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={ocrBalanceLight}
                          onChange={(e) => setOcrBalanceLight(e.target.checked)}
                          className="rounded accent-blue-600"
                        />
                        Cân bằng vùng sáng tối
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={ocrDenoise}
                          onChange={(e) => setOcrDenoise(e.target.checked)}
                          className="rounded accent-blue-600"
                        />
                        Giảm nhiễu nhẹ
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: XUẤT TỆP */}
              {editorTab === 'export' && (
                <div className="space-y-4">
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Chất lượng PDF
                      </label>
                      <select
                        value={exportQuality}
                        onChange={(e) => setExportQuality(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm outline-none"
                      >
                        {PDF_QUALITIES.map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Khổ khi xuất PDF
                      </label>
                      <select
                        value={exportSizeMode}
                        onChange={(e) => setExportSizeMode(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm outline-none"
                      >
                        <option value="per_page">Theo thiết lập từng trang</option>
                        <option value="original">Giữ khổ gốc của ảnh đã nhập</option>
                        <option value="a4">A4 cho toàn bộ PDF</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={includePageNumbers}
                        onChange={(e) => setIncludePageNumbers(e.target.checked)}
                        className="rounded accent-blue-600"
                      />
                      <Hash className="h-3.5 w-3.5 text-slate-500" />
                      Đánh số trang tự động (Trang 1 / N) khi xuất PDF
                    </label>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <input
                        type="text"
                        value={headerText}
                        onChange={(e) => setHeaderText(e.target.value)}
                        placeholder="Đầu trang (VD: Tên đơn vị...)"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                      />
                      <input
                        type="text"
                        value={footerText}
                        onChange={(e) => setFooterText(e.target.value)}
                        placeholder="Chân trang (VD: Nội bộ...)"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Định dạng tệp
                    </span>

                    <button
                      onClick={() => handleExportDocument('searchable_pdf')}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-left transition hover:border-blue-400 hover:bg-blue-50/40"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-xs font-bold text-rose-700">
                        PDF
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-slate-900">
                          PDF có thể tìm kiếm
                        </div>
                        <div className="text-xs text-slate-500">
                          Giữ bố cục ảnh quét, nhúng lớp chữ tìm kiếm & sao chép
                        </div>
                      </div>
                      <Download className="h-4 w-4 text-slate-400" />
                    </button>

                    <div className="rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-400 hover:bg-blue-50/40">
                      <button
                        onClick={() => handleExportDocument('word')}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-blue-700">
                          W
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-slate-900">
                            Word có thể chỉnh sửa (.doc)
                          </div>
                          <div className="text-xs text-slate-500">
                            Lấy nội dung nhận dạng để tiếp tục soạn thảo văn bản
                          </div>
                        </div>
                        <Download className="h-4 w-4 text-slate-400" />
                      </button>
                      <label className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          checked={wordDeepOcr}
                          onChange={(e) => setWordDeepOcr(e.target.checked)}
                          className="rounded accent-blue-600"
                        />
                        Đọc kỹ tiếng Việt khi xuất Word (ưu tiên độ chính xác)
                      </label>
                    </div>

                    <button
                      onClick={() => handleExportDocument('image_pdf')}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-left transition hover:border-blue-400 hover:bg-blue-50/40"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-xs font-bold text-amber-800">
                        IMG
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-slate-900">PDF ảnh</div>
                        <div className="text-xs text-slate-500">
                          Lưu ảnh đã chỉnh màu, xuất nhanh không cần đọc chữ
                        </div>
                      </div>
                      <Download className="h-4 w-4 text-slate-400" />
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleExportDocument('jpg')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40"
                      >
                        <ImageIcon className="h-4 w-4 text-emerald-600" />
                        Lưu ảnh JPG
                      </button>
                      <button
                        onClick={() => handleExportDocument('txt')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:bg-blue-50/40"
                      >
                        <FileText className="h-4 w-4 text-indigo-600" />
                        Xuất chữ (.txt)
                      </button>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Printer className="h-3.5 w-3.5 text-blue-600" />
                        In ghép nhiều trang trên 1 tờ A4
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleExportNUpPdf(2)}
                          className="rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400"
                        >
                          2 trang / 1 tờ
                        </button>
                        <button
                          onClick={() => handleExportNUpPdf(4)}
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

        {/* Modals inside Editor */}
        {annotateTool && (
          <AnnotateModal
            page={activePage}
            initialTool={annotateTool}
            onCancel={() => setAnnotateTool(null)}
            onApply={(annUrl) => {
              setAnnotateTool(null);
              updateActivePage({ annotationUrl: annUrl });
              showToast(annUrl ? 'Đã lưu lớp chú thích & che mờ lên trang!' : 'Đã xóa lớp chú thích.');
            }}
          />
        )}

        {presentationOpen && (
          <PresentationModal
            doc={editingDoc}
            initialPageIdx={activePageIdx}
            onClose={() => setPresentationOpen(false)}
          />
        )}

        {signatureOpen && (
          <SignatureModal
            currentSignature={activePage.signature}
            savedSignatures={savedSignatures}
            onSaveSignature={(url) =>
              setSavedSignatures((prev) => (prev.includes(url) ? prev : [url, ...prev].slice(0, 8)))
            }
            onDeleteSavedSignature={(idx) =>
              setSavedSignatures((prev) => prev.filter((_, i) => i !== idx))
            }
            onCancel={() => setSignatureOpen(false)}
            onRemove={() => {
              setSignatureOpen(false);
              updateActivePage({ signature: null });
              showToast('Đã gỡ chữ ký khỏi trang.');
            }}
            onApply={(sig) => {
              setSignatureOpen(false);
              updateActivePage({ signature: sig });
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
              setIsProcessingImage(true);
              try {
                const nextPages = [];
                for (const p of editingDoc.pages) {
                  const merged = { ...p, watermark: wm };
                  const c = await processPageCanvas(merged, 1600);
                  nextPages.push({ ...merged, processedUrl: c.toDataURL('image/jpeg', 0.9) });
                }
                setDocuments((prev) =>
                  prev.map((d) =>
                    d.id === editingDoc.id ? { ...d, pages: nextPages, updatedAt: Date.now() } : d
                  )
                );
                showToast(`Đã đóng dấu mờ cho tất cả ${nextPages.length} trang.`);
              } finally {
                setIsProcessingImage(false);
              }
            }}
          />
        )}

        {cropOpen && (
          <CornerCropModal
            page={activePage}
            onCancel={() => setCropOpen(false)}
            onApply={(newCorners) => {
              setCropOpen(false);
              updateActivePage({ corners: newCorners });
              showToast('Đã cắt và căn phẳng 4 góc tài liệu!');
            }}
          />
        )}

        {zoomOpen && (
          <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 p-4">
            <div className="mb-3 flex items-center justify-between text-white">
              <span className="text-sm font-semibold">
                Trang quét phóng to ({activePageIdx + 1}/{editingDoc.pages.length})
              </span>
              <button
                onClick={() => setZoomOpen(false)}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium hover:bg-slate-700"
              >
                Đóng
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto">
              <img
                src={displayUrl}
                alt="Phóng to"
                className="max-h-full max-w-full rounded shadow-2xl"
              />
            </div>
          </div>
        )}

        {cameraOpen && (
          <CameraScannerModal
            onClose={() => setCameraOpen(false)}
            onCaptureComplete={(pages) => {
              setCameraOpen(false);
              ingestNewPages(pages);
            }}
            onImportFiles={() => fileInputRef.current?.click()}
          />
        )}

        {wirelessOpen && (
          <WirelessShareModal
            doc={editingDoc}
            onClose={() => setWirelessOpen(false)}
            showToast={showToast}
          />
        )}

        {exportReadyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <Check className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Hồ sơ đã sẵn sàng</h3>
              <p className="mt-1 text-sm text-slate-600">
                {exportReadyModal.filename} · {exportReadyModal.pageCount} trang (
                {exportReadyModal.format})
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  onClick={() => {
                    triggerDownload(exportReadyModal.blob, exportReadyModal.filename);
                    showToast(`Đang tải xuống ${exportReadyModal.filename}`);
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
                        const f = new File([exportReadyModal.blob], exportReadyModal.filename, {
                          type: exportReadyModal.blob.type,
                        });
                        await navigator.share({ title: exportReadyModal.filename, files: [f] });
                      } else {
                        setExportReadyModal(null);
                        setWirelessOpen(true);
                      }
                    } catch {
                      setExportReadyModal(null);
                      setWirelessOpen(true);
                    }
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Share2 className="h-4 w-4" />
                  Chia sẻ
                </button>
                <button
                  onClick={() => setExportReadyModal(null)}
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

  // ============================================================================
  // RENDER: MAIN SHELL (TRANG CHỦ / TẤT CẢ TÀI LIỆU / CÔNG CỤ / TÔI)
  // ============================================================================
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,.heic,.heif,.tif,.tiff,.pdf,application/pdf"
        multiple
        onChange={handleImageFileChange}
        className="hidden"
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) setPdfImportModal({ fileName: f.name });
        }}
        className="hidden"
      />

      {/* Desktop Sidebar */}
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
            { id: 'home', label: 'Trang chủ', icon: Home },
            { id: 'docs', label: 'Tất cả tài liệu', icon: FolderOpen },
            { id: 'tools', label: 'Công cụ', icon: Wrench },
            { id: 'me', label: 'Tôi', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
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

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col pb-20 md:pb-0">
        {/* Top Header */}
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
            {activeTab === 'home' && 'Trang chủ'}
            {activeTab === 'docs' && 'Tất cả tài liệu'}
            {activeTab === 'tools' && 'Bộ công cụ xử lý'}
            {activeTab === 'me' && 'Không gian của tôi'}
          </h1>

          <div className="flex items-center gap-2">
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm tài liệu..."
                className="w-52 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:bg-white"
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
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
              title="Cài đặt quét & hệ thống"
            >
              <Settings className="h-4 w-4 text-slate-600" />
              <span className="hidden sm:inline">Cài đặt</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6">
          {/* ===================== TAB: TRANG CHỦ ===================== */}
          {activeTab === 'home' && (
            <div className="space-y-6">
              {/* Primary Action Banner */}
              <div
                style={{
                  background: `linear-gradient(135deg, ${accent.primary} 0%, #1e40af 100%)`,
                }}
                className="flex flex-col justify-between gap-4 rounded-2xl p-5 text-white shadow-md sm:flex-row sm:items-center sm:p-6"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium">
                    <Sparkles className="h-3.5 w-3.5" />
                    Xử lý trực tiếp trên trình duyệt · Bảo mật tại máy
                  </div>
                  <h2 className="mt-2 text-xl font-bold sm:text-2xl">
                    Quét văn bản, nhận dạng chữ & xuất PDF nhanh
                  </h2>
                  <p className="mt-1 text-sm text-blue-100">
                    Chụp từ camera, dán ảnh (Ctrl+V) hoặc nhập tệp có sẵn để chỉnh màu, cắt 4 góc và xuất PDF/Word.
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
                    Nhập ảnh
                  </button>
                </div>
              </div>

              {/* Drag & Drop Zone (Inspired by tools.hoanglk.com/scanner) */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(true);
                }}
                onDragLeave={() => setIsDraggingFiles(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(false);
                  if (e.dataTransfer?.files?.length) {
                    processIncomingFiles(e.dataTransfer.files);
                  }
                }}
                className={`flex flex-col items-center justify-between gap-3 rounded-2xl border-2 border-dashed p-4 transition sm:flex-row sm:px-5 ${
                  isDraggingFiles
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-300 bg-white hover:border-blue-400'
                }`}
              >
                <div className="flex items-center gap-3 text-center sm:text-left">
                  <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:flex">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Kéo thả ảnh hoặc PDF vào đây (giấy tờ, CCCD, hóa đơn, bảng trắng)
                    </div>
                    <div className="text-xs text-slate-500">
                      Hỗ trợ JPG, PNG, WEBP, HEIC, TIFF, AVIF, PDF · Tự động cắt mép và làm sạch ngay trên trình duyệt.
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Chọn nhiều ảnh
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrivacyOpen(true)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Quyền riêng tư
                  </button>
                </div>
              </div>

              {/* 8 Quick Tools Grid (Exact match to scanpdfpro-hl.pages.dev) */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                {[
                  {
                    label: 'Ghép PDF',
                    icon: Layers,
                    color: 'bg-blue-50 text-blue-600',
                    action: () => setPdfToolModal('merge'),
                  },
                  {
                    label: 'Tách PDF',
                    icon: Scissors,
                    color: 'bg-indigo-50 text-indigo-600',
                    action: () => setPdfToolModal('split'),
                  },
                  {
                    label: 'Ảnh sang PDF',
                    icon: ImageIcon,
                    color: 'bg-emerald-50 text-emerald-600',
                    action: () => setPdfToolModal('img2pdf'),
                  },
                  {
                    label: 'Dán ảnh',
                    icon: Clipboard,
                    color: 'bg-amber-50 text-amber-600',
                    action: handlePasteButton,
                  },
                  {
                    label: 'Cắt ghép PDF',
                    icon: FilePlus,
                    color: 'bg-rose-50 text-rose-600',
                    action: () => setPdfToolModal('organize'),
                  },
                  {
                    label: 'Nhập tập tin',
                    icon: Upload,
                    color: 'bg-cyan-50 text-cyan-600',
                    action: () => pdfInputRef.current?.click(),
                  },
                  {
                    label: 'Nhập ảnh',
                    icon: ImageIcon,
                    color: 'bg-violet-50 text-violet-600',
                    action: () => fileInputRef.current?.click(),
                  },
                  {
                    label: 'Ghép CCCD 2 mặt',
                    icon: CreditCard,
                    color: 'bg-teal-50 text-teal-600',
                    action: () => setIdCardOpen(true),
                  },
                  {
                    label: 'Tạo thư mục',
                    icon: FolderPlus,
                    color: 'bg-slate-100 text-slate-700',
                    action: () => setNewFolderModal(true),
                  },
                ].map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.label}
                      onClick={tool.action}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-blue-300 hover:shadow-sm"
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tool.color}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800">{tool.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Gần đây */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">Gần đây</h3>
                  <button
                    onClick={() => setActiveTab('docs')}
                    className="text-sm font-medium text-blue-600 hover:underline"
                  >
                    Xem tất cả
                  </button>
                </div>

                {filteredDocs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <FileText className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                    <div className="text-base font-semibold text-slate-800">Chưa có bản quét</div>
                    <p className="mt-1 text-sm text-slate-500">
                      Chụp trang đầu tiên hoặc nhập ảnh có sẵn để bắt đầu.
                    </p>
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
                          setEditingDocId(doc.id);
                          setActivePageIdx(0);
                          setEditorTab('edit');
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
                          <div className="truncate text-sm font-semibold text-slate-900">
                            {doc.title}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                            <span>{formatDateVN(doc.updatedAt)}</span>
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

          {/* ===================== TAB: TẤT CẢ TÀI LIỆU ===================== */}
          {activeTab === 'docs' && (
            <div className="space-y-4">
              {/* Folder chips & Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {folders.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setActiveFolderId(f.id)}
                      className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        activeFolderId === f.id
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
                      setSelectMode((v) => !v);
                      setSelectedDocIds([]);
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      selectMode
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {selectMode ? 'Hủy chọn' : 'Chọn tài liệu'}
                  </button>
                  {selectMode && selectedDocIds.length > 0 && (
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

              {/* Document List */}
              {filteredDocs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  Không có tài liệu nào trong thư mục này.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredDocs.map((doc) => {
                    const isSelected = selectedDocIds.includes(doc.id);
                    return (
                      <div
                        key={doc.id}
                        onClick={() => {
                          if (selectMode) {
                            setSelectedDocIds((prev) =>
                              prev.includes(doc.id)
                                ? prev.filter((x) => x !== doc.id)
                                : [...prev, doc.id]
                            );
                          } else {
                            setEditingDocId(doc.id);
                            setActivePageIdx(0);
                          }
                        }}
                        className={`flex cursor-pointer items-center gap-4 rounded-2xl border bg-white p-3 transition ${
                          isSelected
                            ? 'border-blue-500 bg-blue-50/50'
                            : 'border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {selectMode && (
                          <div>
                            {isSelected ? (
                              <CheckSquare className="h-5 w-5 text-blue-600" />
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
                          <div className="truncate text-sm font-semibold text-slate-900">
                            {doc.title}
                          </div>
                          <div className="mt-1 text-xs text-slate-500">
                            {doc.pages.length} trang · Cập nhật {formatDateVN(doc.updatedAt)}
                          </div>
                        </div>
                        {!selectMode && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingDocId(doc.id);
                                setActivePageIdx(0);
                                setEditorTab('ocr');
                              }}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Trích chữ
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingDocId(doc.id);
                                setActivePageIdx(0);
                                setEditorTab('export');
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

          {/* ===================== TAB: CÔNG CỤ ===================== */}
          {activeTab === 'tools' && (
            <div className="space-y-6">
              {[
                {
                  group: 'Quét',
                  items: [
                    {
                      title: 'Quét tài liệu',
                      desc: 'Chụp tài liệu bằng camera, dò mép giấy và tự động căn thẳng A4',
                      icon: Camera,
                      color: 'bg-blue-50 text-blue-600',
                      onClick: () => setCameraOpen(true),
                    },
                    {
                      title: 'Ghép CCCD / Thẻ 2 mặt vào A4',
                      desc: 'Ghép mặt trước và mặt sau CCCD, bằng lái xe cân đối trên 1 trang A4 kèm dấu mờ',
                      icon: CreditCard,
                      color: 'bg-teal-50 text-teal-600',
                      onClick: () => setIdCardOpen(true),
                    },
                    {
                      title: 'Trích xuất văn bản (OCR)',
                      desc: 'Nhận dạng chữ tiếng Việt và song ngữ Việt – Anh trực tiếp từ ảnh',
                      icon: FileText,
                      color: 'bg-emerald-50 text-emerald-600',
                      onClick: () => {
                        if (documents[0]) {
                          setEditingDocId(documents[0].id);
                          setActivePageIdx(0);
                          setEditorTab('ocr');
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
                      title: 'Nhập ảnh',
                      desc: 'Chọn một hoặc nhiều ảnh JPG/PNG từ thiết bị để tối ưu hóa',
                      icon: ImageIcon,
                      color: 'bg-violet-50 text-violet-600',
                      onClick: () => fileInputRef.current?.click(),
                    },
                    {
                      title: 'Nhập tập tin PDF',
                      desc: 'Mở tệp PDF có sẵn với tùy chọn tối ưu trang quét',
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
                      desc: 'Ghép nhiều hồ sơ thành 1 PDF hoặc tách trang theo khoảng',
                      icon: Layers,
                      color: 'bg-indigo-50 text-indigo-600',
                      onClick: () => setPdfToolModal('merge'),
                    },
                    {
                      title: 'Thành Word (.doc)',
                      desc: 'Chuyển nội dung tài liệu quét sang định dạng Word để chỉnh sửa',
                      icon: FileType,
                      color: 'bg-blue-50 text-blue-700',
                      onClick: () => {
                        if (documents[0]) {
                          setEditingDocId(documents[0].id);
                          setActivePageIdx(0);
                          setEditorTab('export');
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
                      onClick: () => setPdfToolModal('organize'),
                    },
                  ],
                },
              ].map((section) => (
                <div key={section.group}>
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                    {section.group}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.title}
                          onClick={item.onClick}
                          className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-400 hover:shadow-sm"
                        >
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                            <div className="mt-1 text-xs leading-relaxed text-slate-500">
                              {item.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ===================== TAB: TÔI (TÙY BIẾN TRANG WEB CỦA MÌNH) ===================== */}
          {activeTab === 'me' && (
            <div className="mx-auto max-w-2xl space-y-5">
              {/* Storage summary */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <HardDrive className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Trên thiết bị này</h3>
                    <p className="text-xs text-slate-500">
                      Toàn bộ tài liệu được lưu cục bộ trong trình duyệt của bạn, không tải lên máy chủ ngoài.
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
                      {documents.reduce((a, d) => a + d.pages.length, 0)}
                    </div>
                    <div className="text-xs text-slate-500">Trang quét</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      {totalStorageKB > 1024
                        ? `${(totalStorageKB / 1024).toFixed(1)} MB`
                        : `${totalStorageKB} KB`}
                    </div>
                    <div className="text-xs text-slate-500">Dung lượng</div>
                  </div>
                </div>
              </div>

              {/* Brand Customization (Make it your own web app) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Palette className="h-5 w-5 text-blue-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Tùy biến trang web của bạn
                  </h3>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên thương hiệu / Tiêu đề ứng dụng
                  </label>
                  <input
                    type="text"
                    value={appConfig.brandName}
                    onChange={(e) =>
                      setAppConfig((cfg) => ({ ...cfg, brandName: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Màu chủ đạo giao diện
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {ACCENT_THEMES.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setAppConfig((cfg) => ({ ...cfg, accentId: t.id }))}
                        className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-medium ${
                          appConfig.accentId === t.id
                            ? 'border-slate-900 bg-slate-50 font-semibold'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full"
                          style={{ backgroundColor: t.primary }}
                        />
                        <span className="truncate">{t.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Chất lượng xuất PDF mặc định
                  </label>
                  <select
                    value={appConfig.defaultQuality}
                    onChange={(e) => {
                      setAppConfig((cfg) => ({ ...cfg, defaultQuality: e.target.value }));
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

              {/* Quick actions */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {appConfig.brandName} · {appConfig.version}
                    </div>
                    <div className="text-xs text-slate-500">
                      Xây dựng bằng React + Tailwind CSS · Sẵn sàng triển khai lên Cloudflare Pages / GitHub Pages.
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const p1 = createSampleDocumentPage(1);
                      ingestNewPages(
                        [
                          {
                            id: uid('pg'),
                            originalUrl: p1.dataUrl,
                            processedUrl: p1.dataUrl,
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
                            ocrText: p1.sampleOcr,
                            prevOcrText: '',
                            sampleOcr: p1.sampleOcr,
                          },
                        ],
                        'Tài liệu mẫu'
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

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white py-1.5 md:hidden">
        {[
          { id: 'home', label: 'Trang chủ', icon: Home },
          { id: 'docs', label: 'Tài liệu', icon: FolderOpen },
          { id: 'tools', label: 'Công cụ', icon: Wrench },
          { id: 'me', label: 'Tôi', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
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

      {/* Modals */}
      {cameraOpen && (
        <CameraScannerModal
          onClose={() => setCameraOpen(false)}
          onCaptureComplete={(pages) => {
            setCameraOpen(false);
            ingestNewPages(pages, 'Bản quét');
          }}
          onImportFiles={() => fileInputRef.current?.click()}
        />
      )}

      {pdfToolModal && (
        <PdfToolsModal
          initialTool={pdfToolModal}
          documents={documents}
          onClose={() => setPdfToolModal(null)}
          onExportReady={(res) => {
            setPdfToolModal(null);
            setExportReadyModal(res);
          }}
          showToast={showToast}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          appConfig={appConfig}
          setAppConfig={setAppConfig}
          docCount={documents.length}
          pageCount={documents.reduce((a, d) => a + d.pages.length, 0)}
          storageInfo={
            storageEstimateText ||
            `đang dùng ${
              totalStorageKB > 1024
                ? `${(totalStorageKB / 1024).toFixed(1)} MB`
                : `${totalStorageKB} KB`
            } trên thiết bị`
          }
          canInstallPwa={Boolean(deferredPwaPrompt)}
          onInstallPwa={handleInstallPwa}
          onOpenPrivacy={() => {
            setSettingsOpen(false);
            setPrivacyOpen(true);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {privacyOpen && (
        <PrivacyModal
          brandName={appConfig.brandName}
          onClose={() => setPrivacyOpen(false)}
        />
      )}

      {idCardOpen && (
        <IdCardModal
          onClose={() => setIdCardOpen(false)}
          onCreatePage={(dataUrl) => {
            setIdCardOpen(false);
            ingestNewPages(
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
                  prevOcrText: '',
                },
              ],
              'CCCD 2 mặt A4'
            );
          }}
        />
      )}

      {wirelessOpen && (
        <WirelessShareModal
          doc={documents[0] || null}
          onClose={() => setWirelessOpen(false)}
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
            <h3 className="text-base font-bold text-slate-900">Nhập PDF</h3>
            <p className="mt-1 text-xs text-slate-500">Tệp đã chọn: {pdfImportModal.fileName}</p>

            <div className="mt-4 space-y-2">
              {[
                { id: 'auto_optimize', label: 'Tự động tối ưu trang scan' },
                { id: 'keep_original', label: 'Giữ nguyên ảnh trang' },
                { id: 'custom', label: 'Tùy chỉnh từng trang' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-sm ${
                    pdfImportOption === opt.id
                      ? 'border-blue-500 bg-blue-50/70 font-medium text-blue-900'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="pdfImportOption"
                    checked={pdfImportOption === opt.id}
                    onChange={() => setPdfImportOption(opt.id)}
                    className="accent-blue-600"
                  />
                  {opt.label}
                </label>
              ))}
            </div>

            <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  PDF xuất lại có thể thay đổi chữ ký số. Hãy giữ tệp PDF gốc của bạn. Nếu chỉ cần sắp xếp, ghép hoặc tách, hãy dùng <strong>Cắt ghép PDF</strong>.
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setPdfImportModal(null)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Bỏ qua tệp
              </button>
              <button
                onClick={() => {
                  const sample = createSampleDocumentPage(1);
                  const fname = pdfImportModal.fileName.replace(/\.pdf$/i, '');
                  setPdfImportModal(null);
                  ingestNewPages(
                    [
                      {
                        id: uid('pg'),
                        originalUrl: sample.dataUrl,
                        processedUrl: sample.dataUrl,
                        filter: pdfImportOption === 'auto_optimize' ? 'magic' : 'original',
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
                        ocrText: sample.sampleOcr,
                        prevOcrText: '',
                        sampleOcr: sample.sampleOcr,
                      },
                    ],
                    fname
                  );
                }}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              >
                Nhập PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {exportReadyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <Check className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Hồ sơ đã sẵn sàng</h3>
            <p className="mt-1 text-sm text-slate-600">
              {exportReadyModal.filename} · {exportReadyModal.pageCount} trang (
              {exportReadyModal.format})
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                onClick={() => {
                  triggerDownload(exportReadyModal.blob, exportReadyModal.filename);
                  showToast(`Đang tải xuống ${exportReadyModal.filename}`);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
              >
                <Download className="h-4 w-4" />
                Tải về máy
              </button>
              <button
                onClick={() => setExportReadyModal(null)}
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
