# Quét Văn Bản Pro (v2.9.0 — Bản Hoàn Thiện)

Ứng dụng web quét tài liệu chuẩn A4, nhận dạng chữ tiếng Việt (OCR), ghép/tách PDF và xuất Word hoạt động trực tiếp trên trình duyệt, không thu thập dữ liệu lên máy chủ ngoài.

## Các nâng cấp & sửa lỗi đã hoàn thiện trong phiên bản 2.9.0

1. **Nhập & Đọc tệp PDF thật (`PDF.js`):**
   - Kết xuất thực tế tất cả các trang từ tệp `.pdf` người dùng tải lên (thay thế hoàn toàn bản giả lập ảnh mẫu trước đây).
   - Tự động trích xuất sẵn lớp văn bản tiếng Việt và tọa độ dòng (`bbox`) có trong PDF gốc.
   - Bổ sung nút **"+ Nạp tệp PDF từ máy"** trực tiếp ngay trong **Bộ công cụ PDF** (Ghép PDF, Tách PDF, Cắt ghép PDF).
2. **Searchable PDF giữ nguyên 100% dấu Tiếng Việt Unicode:**
   - Nhúng font Type0 `/Identity-H` kèm bảng ánh xạ `/ToUnicode` CMap chuẩn Adobe và mã hóa chuỗi `UTF-16BE`, giúp tìm kiếm (`Ctrl+F`) và sao chép tiếng Việt có dấu chính xác trên Chrome, Edge, Firefox, Adobe Reader...
   - Định vị lớp chữ ẩn khớp theo tọa độ dòng (`ocrLines`) thực tế trên trang ảnh.
3. **Lưu trữ cục bộ dung lượng lớn bằng `IndexedDB`:**
   - Chuyển từ `localStorage` (giới hạn 5 MB) sang `IndexedDB` (hỗ trợ hàng trăm MB – GB trên trình duyệt), tự động chuyển tiếp dữ liệu cũ không lo mất trang quét khi F5.
4. **Kính lúp phóng đại 2.8× thực tế khi cắt 4 góc:**
   - Hiển thị ô kính lúp Canvas phóng đại trực tiếp vùng ảnh quanh góc/cạnh đang kéo kèm tâm ngắm chữ thập (`+`).
5. **Chia sẻ không dây P2P & Mã QR thật (`WebRTC PeerJS` + `QRCode`):**
   - Tạo mã QR chuẩn ISO quét được thật bằng điện thoại / Zalo.
   - Truyền tài liệu trực tiếp giữa 2 thiết bị qua mã 6 chữ số (WebRTC DataChannel), quét mã QR lấy trực tiếp văn bản OCR offline, hoặc xuất/nhập gói `.qvb.json`.
6. **Hoàn thiện toàn bộ logic OCR & Xuất Word:**
   - Nối đầy đủ thuật toán tiền xử lý ảnh trên Canvas cho 3 tùy chọn: **Căn thẳng chữ nghiêng nhẹ (±6°)**, **Cân bằng vùng sáng tối cục bộ**, **Giảm nhiễu hạt giấy 3×3**.
   - Nối `Bố cục nhận dạng` vào `tessedit_pageseg_mode` (PSM 3 / 6 / 11) của Tesseract, thêm nút **Đọc kỹ toàn bộ trang**.
   - Xuất Word tự động dựng bảng `<table>` có viền khi phát hiện cấu trúc bảng/hàng hoặc chia 2 cột văn bản, hỗ trợ tự động chạy OCR cho trang chưa đọc chữ trước khi xuất Word.
   - Tách riêng thuật toán bộ lọc **Tự động** (cân bằng histogram tự nhiên) và **Tài liệu rõ** (làm trắng nền giấy).
   - Giải mã thật định dạng ảnh `.tif/.tiff` (kể cả TIFF nhiều trang) và `.heic/.heif`.
7. **Chuẩn hóa PWA & Biên dịch sẵn Tailwind CSS:**
   - Loại bỏ script runtime `cdn.tailwindcss.com`, tích hợp sẵn CSS đã biên dịch, `manifest.webmanifest`, `sw.js` và `icon.svg`.

---

## Cách sử dụng & Triển khai

### 1. Chạy ngay hoặc triển khai trực tiếp (Cloudflare Pages / GitHub Pages)
Thư mục `dist/` (hoặc gói `Quet-Van-Ban-Pro-Deploy.zip`) đã chứa sẵn bản build hoàn chỉnh:
- Mở trực tiếp tệp `dist/index.html` trên trình duyệt để dùng ngay, hoặc
- Kéo thả tệp `Quet-Van-Ban-Pro-Deploy.zip` (hoặc thư mục `dist/`) lên **Cloudflare Pages → Direct Upload** / **GitHub Pages**.

### 2. Chỉnh sửa mã nguồn (Chế độ lập trình viên)
```bash
npm install
npm run dev
npm run build
```
