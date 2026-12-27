# Quét Văn Bản Pro (v3.0.0 — Chuẩn CamScanner Pro)

Ứng dụng web chụp ảnh quét tài liệu, tạo tệp PDF chuyên nghiệp chuẩn **CamScanner**, nhận dạng chữ tiếng Việt (OCR), ghép/tách PDF và xuất Word — chạy trực tiếp trên trình duyệt, không tải dữ liệu lên máy chủ ngoài.

## Tính năng chụp ảnh & tạo PDF chuẩn CamScanner (v3.0.0)

### 1. Camera Studio 5 chế độ chụp chuyên nghiệp
- **Tài liệu (Single):** Dò 4 góc trực tiếp, vòng tiến trình tự chụp khi giữ yên máy, tùy chọn *1 chạm tải PDF A4*.
- **Hàng loạt (Batch):** Chụp liên tục nhiều trang kèm thanh **cuộn phim xem lại (Filmstrip Drawer)** để xoay/xóa từng ảnh ngay trong camera trước khi nhấn *Xong*.
- **Sách (2 trang):** Vạch chia gáy sách ở giữa màn hình, chọn hướng đọc `Trái → Phải` / `Phải → Trái`. 1 lần bấm chụp tự tách đôi thành 2 trang A4 và làm phẳng bóng tối gáy sách.
- **Thẻ CCCD (2 mặt):** Khung chuẩn ISO `85.6 × 54 mm`, quy trình chụp 2 bước Mặt trước → Mặt sau, tự ghép cân đối lên 1 trang A4 kèm tùy chọn dấu mờ bảo vệ.
- **Bảng trắng / Slide:** Tự động kích hoạt bộ lọc khử nền bảng, nổi bật nét bút dạ.
- **Điều khiển camera chuyên nghiệp:** Đèn Flash (Torch), Zoom (`1× / 1.5× / 2×`), lưới căn chỉnh `3×3`, **thước cân bằng góc nghiêng (`Spirit Level`)**, **hẹn giờ chụp (`0s / 3s / 5s`)**, chạm lấy nét (`Tap-to-Focus`), thanh chọn nhanh bộ lọc trực tiếp & âm thanh/hiệu ứng nháy màn trập.

### 2. Xử lý ảnh & Bộ lọc màu nâng cao
- **13 bộ lọc chuyên dụng**, bổ sung 3 bộ lọc chuẩn CamScanner:
  - **Khử bóng đổ (`shadow_free`):** Phân chia lưới chiếu sáng đa tỷ lệ để xóa bóng tay/điện thoại, giữ nguyên màu con dấu đỏ & chữ ký xanh.
  - **Đen trắng nét (`bw_pro`):** Thuật toán ngưỡng thích ứng **Bradley-Roth Integral Image** cho nét chữ sắc mịn chuẩn máy photocopy.
  - **Tiết kiệm mực (`eco_print`):** Nền trắng tinh, giảm độ đậm mực khi in số lượng lớn.
- **Tách đôi trang sách** ngay trong trình chỉnh sửa cho mọi ảnh trang đôi.
- **Xóa ngón tay / Vết bẩn thông minh** trong công cụ Chú thích (tự lấy mẫu màu nền giấy xung quanh vùng quét để phủ hòa trộn tự nhiên).

### 3. Xuất PDF chuyên nghiệp & Bảo mật 128-bit thật
- **Đầy đủ khổ giấy chuẩn:** `A4`, `A3`, `A5`, `B5`, `Letter`, `Legal`, theo từng trang hoặc giữ khổ gốc.
- **Hướng giấy** (`Tự động / Dọc / Ngang`), **Căn lề in văn phòng** (`0 mm / 8 mm / 15 mm / 22 mm`), chế độ `Vừa khung (không cắt mép)` / `Lấp đầy`.
- **Đánh số trang linh hoạt** (Góc phải dưới / Giữa dưới / Góc phải trên, 3 định dạng), Đầu trang & Chân trang.
- **Nén ảnh & Ước tính dung lượng trực tiếp:** 5 mức chất lượng (từ `Siêu nhẹ 100 PPI` gửi Zalo/Email đến `MAX`), kèm thanh trượt tùy chỉnh JPEG `40%–96%`.
- **Mật khẩu bảo vệ PDF (Mã hóa RC4 128-bit thật chuẩn ISO 32000-1 V=2, R=3):** Mở bằng Adobe Reader / Chrome / Edge sẽ hỏi mật khẩu thật.
- **Xem trước & In PDF trực tiếp (`PdfPreviewModal`)** mô phỏng đúng lề trắng, tỷ lệ khổ giấy & số trang.
- **Xuất Ảnh dài liền mạch (`.jpg`)** nối dọc toàn bộ các trang thành 1 ảnh duy nhất để chia sẻ nhanh qua Zalo/Facebook.
- **Searchable PDF giữ 100% dấu tiếng Việt Unicode** (font Type0 `/Identity-H` + `/ToUnicode` CMap `UTF-16BE`).

### 4. Các tính năng nền tảng giữ nguyên từ v2.9.0
- Đọc & nhập tệp PDF thật bằng `PDF.js` (giữ sẵn lớp chữ tiếng Việt & tọa độ dòng).
- Lưu trữ cục bộ dung lượng lớn bằng `IndexedDB`.
- Kính lúp phóng đại `2.8×` khi cắt 4 góc.
- Chia sẻ không dây WebRTC P2P & Mã QR chuẩn ISO thật (hỗ trợ cả QR văn bản offline & gói `.qvb.json`).
- Tiền xử lý OCR đầy đủ (căn thẳng ±6°, cân bằng sáng, lọc trung vị 3×3) & dựng bảng/2 cột khi xuất Word.
- Giải mã ảnh `.tif/.tiff` nhiều trang & `.heic/.heif`, chuẩn hóa PWA.

---

## Cách sử dụng & Triển khai
- Mở trực tiếp `dist/index.html` hoặc kéo thả `Quet-Van-Ban-Pro-Deploy.zip` lên **Cloudflare Pages → Direct Upload** / **GitHub Pages**.
- Chế độ lập trình viên:
```bash
npm install
npm run dev
npm run build
```
