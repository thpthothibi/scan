export const LEGACY_STORAGE_KEY = 'quet_van_ban_pro_state_v1';
export const IDB_NAME = 'quet_van_ban_pro_db_v2';
export const IDB_STORE = 'app_state';

export const FILTERS = [
  { id: 'admin_pro', name: 'Hành chính Pro', desc: 'Cân bằng nền cục bộ; ưu tiên màu con dấu và chữ ký' },
  { id: 'auto', name: 'Tự động', desc: 'Cân bằng trắng & tương phản thông minh' },
  { id: 'magic', name: 'Màu kỳ diệu', desc: 'Cân bằng nền cục bộ và bảo toàn mực màu' },
  { id: 'shadow_free', name: 'Khử bóng đổ', desc: 'Xóa bóng tay/điện thoại, giữ chữ & màu tự nhiên' },
  { id: 'bw_pro', name: 'Đen trắng nét', desc: 'Ngưỡng cục bộ siêu nét, khử bóng chuẩn photocopy' },
  { id: 'eco_print', name: 'Tiết kiệm mực', desc: 'Nền trắng tinh, giảm độ đậm mực khi in số lượng lớn' },
  { id: 'original', name: 'Gốc', desc: 'Giữ nguyên màu ảnh gốc' },
  { id: 'vivid', name: 'Sống động', desc: 'Tăng màu tươi & tương phản' },
  { id: 'gray', name: 'Thang xám', desc: 'Chuyển xám cân bằng độ nét' },
  { id: 'bw', name: 'Đen trắng', desc: 'Đen trắng thích ứng sắc nét chuẩn in' },
  { id: 'whiteboard', name: 'Bảng trắng', desc: 'Khử nền bảng, nổi nét bút dạ' },
  { id: 'photo', name: 'Ảnh chụp', desc: 'Cân bằng sáng tự nhiên cho ảnh' },
  { id: 'lighten', name: 'Sáng nền', desc: 'Khử bóng mờ, sáng đều trang' },
  { id: 'ink', name: 'Đậm mực', desc: 'Tăng tương phản nét chữ mờ' },
];

export const PDF_QUALITIES = [
  { id: 'tiny', label: 'Siêu nhẹ · tối đa 100 PPI A4', jpegQuality: 0.66, maxDim: 1169 },
  { id: 'eco', label: 'Tiết kiệm · tối đa 150 PPI A4', jpegQuality: 0.78, maxDim: 1754 },
  { id: 'hd', label: 'HD · tối đa 225 PPI A4', jpegQuality: 0.90, maxDim: 2631 },
  { id: 'uhd', label: 'Ultra HD · tối đa 300 PPI A4', jpegQuality: 0.94, maxDim: 3508 },
  { id: 'max', label: 'MAX · tối đa 4096 px; không nội suy tăng kích thước', jpegQuality: 0.96, maxDim: 4096 },
];

export const PDF_PAGE_SIZES = [
  { id: 'a4', label: 'A4 (210 × 297 mm)', ptW: 595.28, ptH: 841.89 },
  { id: 'a3', label: 'A3 (297 × 420 mm)', ptW: 841.89, ptH: 1190.55 },
  { id: 'a5', label: 'A5 (148 × 210 mm)', ptW: 419.53, ptH: 595.28 },
  { id: 'b5', label: 'B5 (176 × 250 mm)', ptW: 498.90, ptH: 708.66 },
  { id: 'letter', label: 'Letter (216 × 279 mm)', ptW: 612, ptH: 792 },
  { id: 'legal', label: 'Legal (216 × 356 mm)', ptW: 612, ptH: 1008 },
  { id: 'per_page', label: 'Theo thiết lập từng trang', ptW: 595.28, ptH: 841.89 },
  { id: 'original', label: 'Giữ khổ gốc của ảnh', ptW: 595.28, ptH: 841.89 },
];

export const PDF_MARGINS = [
  { id: 'none', label: 'Không lề (0 mm · Tràn trang)', pt: 0 },
  { id: 'narrow', label: 'Lề hẹp (8 mm)', pt: 22.68 },
  { id: 'normal', label: 'Lề chuẩn văn phòng (15 mm)', pt: 42.52 },
  { id: 'wide', label: 'Lề rộng đóng gáy (22 mm)', pt: 62.36 },
];

export const ACCENTS = [
  { id: 'blue', name: 'Xanh dương chuẩn', primary: '#2563eb', soft: '#eff6ff', ring: 'ring-blue-500' },
  { id: 'emerald', name: 'Xanh ngọc lục bảo', primary: '#059669', soft: '#ecfdf5', ring: 'ring-emerald-500' },
  { id: 'indigo', name: 'Tím chàm hiện đại', primary: '#4f46e5', soft: '#eef2ff', ring: 'ring-indigo-500' },
  { id: 'slate', name: 'Tối giản chuyên nghiệp', primary: '#1e293b', soft: '#f1f5f9', ring: 'ring-slate-500' },
];

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatDateTime(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function estimateDataUrlKB(dataUrl) {
  return dataUrl ? Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)) : 0;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function copyToClipboard(text) {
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
  } catch {}
  document.body.removeChild(ta);
}

export function generateSampleDocument(variant = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 1188;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 840, 1188);
  bg.addColorStop(0, '#f4f0e6');
  bg.addColorStop(0.5, '#fbf9f3');
  bg.addColorStop(1, '#ede7d9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 840, 1188);

  const vignette = ctx.createRadialGradient(420, 594, 260, 420, 594, 720);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(90,75,55,0.14)');
  ctx.fillStyle = vignette;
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
      '   (Searchable PDF tiếng Việt) và bản thảo Word (.doc) nhằm tối ưu hóa',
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
      sampleOcr: `CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập - Tự do - Hạnh phúc

TP. Hồ Chí Minh, ngày 24 tháng 12 năm 2026

THÔNG BÁO KẾ HOẠCH SỐ HÓA HỒ SƠ

Kính gửi: Các phòng ban và cán bộ phụ trách lưu trữ,

1. Mục tiêu triển khai:
Chuyển đổi toàn bộ hồ sơ giấy sang định dạng PDF có thể tìm kiếm (Searchable PDF tiếng Việt) và bản thảo Word (.doc) nhằm tối ưu hóa tra cứu, lưu trữ và chia sẻ tài liệu nội bộ nhanh chóng, chính xác.

2. Quy chuẩn quét và xử lý tài liệu:
- Khổ giấy chuẩn: A4 (210 × 297 mm), căn thẳng 4 góc mép giấy.
- Bộ lọc màu khuyến nghị: Tài liệu rõ hoặc Đen trắng sắc nét.
- Độ phân giải xuất bản: HD (225 PPI) hoặc Ultra HD (300 PPI).
- Kiểm tra nhận dạng chữ tiếng Việt (OCR) trước khi lưu trữ.

3. Thời gian hoàn thành: Trước ngày 31/12/2026.

Đề nghị các đơn vị nghiêm túc phối hợp thực hiện đúng tiến độ.

NGƯỜI LẬP KẾ HOẠCH
Nguyễn Văn Minh`,
    };
  }

  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BẢNG TỔNG HỢP DANH MỤC HỒ SƠ QUÉT', 420, 86);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('Đợt kiểm kê Quý IV / 2026 — Lưu trữ điện tử', 420, 124);

  const headers = ['STT', 'Mã hồ sơ', 'Tên tài liệu', 'Số trang', 'Trạng thái'];
  const cols = [60, 120, 260, 560, 660, 780];
  const rows = [
    ['01', 'HS-2026-01', 'Quyết định phân công nhiệm vụ', '04', 'Hoàn tất'],
    ['02', 'HS-2026-02', 'Biên bản họp tổng kết năm', '06', 'Hoàn tất'],
    ['03', 'HS-2026-03', 'Hợp đồng cung cấp thiết bị', '12', 'Đang soát'],
    ['04', 'HS-2026-04', 'Bảng dự toán kinh phí 2027', '05', 'Hoàn tất'],
    ['05', 'HS-2026-05', 'Danh sách nhân sự cập nhật', '03', 'Chờ ký'],
  ];

  let y = 190;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(60, y, 720, 44);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(60, y, 720, 44);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  headers.forEach((h, idx) => {
    ctx.fillText(h, cols[idx] + 10, y + 14);
  });
  y += 44;

  ctx.font = '16px sans-serif';
  rows.forEach((row) => {
    ctx.strokeRect(60, y, 720, 48);
    row.forEach((cell, idx) => {
      ctx.fillText(cell, cols[idx] + 10, y + 16);
    });
    y += 48;
  });

  cols.forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 190);
    ctx.lineTo(x, y);
    ctx.stroke();
  });

  ctx.fillStyle = '#334155';
  ctx.font = 'italic 16px sans-serif';
  ctx.fillText(
    'Ghi chú: Dữ liệu mẫu dùng để thử nghiệm tính năng Cắt 4 góc, Bộ lọc, OCR và Xuất PDF/Word.',
    60,
    y + 48
  );

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.9),
    sampleOcr: `BẢNG TỔNG HỢP DANH MỤC HỒ SƠ QUÉT
Đợt kiểm kê Quý IV / 2026 — Lưu trữ điện tử

STT | Mã hồ sơ | Tên tài liệu | Số trang | Trạng thái
01 | HS-2026-01 | Quyết định phân công nhiệm vụ | 04 | Hoàn tất
02 | HS-2026-02 | Biên bản họp tổng kết năm | 06 | Hoàn tất
03 | HS-2026-03 | Hợp đồng cung cấp thiết bị | 12 | Đang soát
04 | HS-2026-04 | Bảng dự toán kinh phí 2027 | 05 | Hoàn tất
05 | HS-2026-05 | Danh sách nhân sự cập nhật | 03 | Chờ ký

Ghi chú: Dữ liệu mẫu dùng để thử nghiệm tính năng Cắt 4 góc, Bộ lọc, OCR và Xuất PDF/Word.`,
  };
}
