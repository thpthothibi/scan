# Quét Văn Bản Pro v4.0 — Scan Pro HD
Nâng cấp trực tiếp từ v3.0 của chủ ứng dụng. Mục tiêu: ưu tiên chất lượng camera và ảnh scan, giữ những luồng chỉnh sửa tài liệu, OCR, PDF, Word và quản lý hồ sơ đã có.

## Cách chạy và triển khai
- Dùng thử: giải nén, mở `dist/index.html`. Chế độ mở file HTML có thể bị giới hạn camera, Worker, PWA hoặc nhập PDF tùy trình duyệt.
- **Khuyến nghị:** triển khai toàn bộ nội dung thư mục `dist/` tại một website HTTPS (GitHub Pages hoặc Cloudflare Pages). Không chỉ chép index.html: phải giữ `vendor/`, `sw.js`, icon, manifest.
- Bản Deploy.zip có index.html ngay ở gốc, để tải lên Cloudflare Pages hoặc giải nén vào repo GitHub Pages.
- Muốn cập nhật website cũ: vào tab **Tôi**, sao lưu dữ liệu trước; triển khai ở cùng origin nếu cần tiếp tục IndexedDB cũ. Không xóa bộ nhớ trình duyệt trước khi sao lưu. Thử bản mới trên subpath/site thử nghiệm trước khi đưa vào sử dụng chính thức.
- Android/Chrome/Edge: cho phép camera; chụp trực tiếp nếu ImageCapture được thiết bị hỗ trợ.
- iPhone/Safari hoặc trình duyệt không hỗ trợ chụp ảnh tĩnh API: dùng nút **Camera gốc · HD** để chụp hoặc chọn ảnh. Đây là phương án ưu tiên chất lượng.
- OCR tiếng Việt cần mạng để tải Tesseract.js và dữ liệu ngôn ngữ; HEIC và chia sẻ không dây cũng có phụ thuộc ngoài. Xử lý scan và PDF ảnh chạy tại máy.

## Các nâng cấp
- Yêu cầu camera tới 3840 × 2160, ưu tiên tỉ lệ 4:3; dùng độ phân giải thực tế do hệ điều hành/trình duyệt cung cấp. Thử ImageCapture.takePhoto khi khả dụng, fallback khung video. Camera gốc HD là phương án độc lập. Không tự tạo tài liệu mẫu khi camera chưa sẵn sàng, mẫu chỉ khi người dùng chủ động thử.
- Tự chụp có đánh giá độ sáng, độ nét (Laplacian heuristic), ổn định góc, độ tin cậy; khóa tránh chụp đồng thời. Zoom số không còn tự giảm chi tiết ảnh.
- Thuật toán nhận diện mép mới viết bằng JavaScript: Sobel, Hough định hướng, lựa chọn bốn cạnh theo điểm tin cậy và diện tích; kiểm lại hình học trên ảnh nguồn, giữ cả ảnh nếu không tin cậy; có cảnh báo để cắt thủ công. Không sử dụng OpenCV.js hay mô hình AI tạo sinh.
- Bộ lọc **Hành chính Pro**, cập nhật Magic và Khử bóng đổ: cân bằng trắng theo lưới percentile, nội suy thích ứng theo biên bóng, tăng tương phản mềm, giữ màu mực; chạy khâu chuẩn hóa qua Web Worker nội tuyến hỗ trợ fallback. Không biến chữ/con dấu có thật thành nội dung do AI vẽ mới.
- Nắn phối cảnh từ ảnh nguồn, không thu nhỏ mọi ảnh xuống 1800px. Giới hạn tối đa ảnh làm việc 6000px cạnh dài và 24 triệu điểm ảnh, bản MAX đầu ra 4096px nhằm bảo vệ bộ nhớ. Xem trước nhẹ 1600px; PDF xuất lại từ ảnh nguồn.
- Chất lượng PDF A4 tối đa 100/150/225/300 PPI theo profile; 300 PPI dùng 2480 × 3508 px khi ảnh nguồn và vùng crop đủ lớn. Không tự nội suy để giả độ nét. Khổ/biên khác A4 sẽ có PPI khác; kiểm tra ảnh thật.
- Chụp CCCD: bố trí hai mặt trên A4 2480 × 3508; kích thước thẻ danh nghĩa 85.6 × 54mm, có dấu mờ; chế độ camera gốc có thể cần người dùng chụp khít thẻ.
- OCR dựng lại từ ảnh chất lượng cao trong chế độ sâu thay vì chỉ thumbnail. Không cam kết nhận dạng 100% chính xác.
- Xuất Word DOCX thực qua docx, Times New Roman, bố cục A4, dựng bảng/cột theo OCR, chèn ảnh nếu chưa nhận dạng.
- Ghép/tách/sắp xếp các PDF vừa nạp khi bật tùy chọn giữ PDF gốc: dùng pdf-lib copy trang để giữ nội dung vector. Với hồ sơ scan, PDF đã nhập từ trước hoặc trộn ảnh, vẫn có chế độ xuất lại từ ảnh. Tệp PDF mới không bảo toàn chữ ký số.
- Khi che/chú thích, xóa OCR cũ và không nhúng lớp OCR vào PDF của trang có annotation; DOCX dùng ảnh đã kết xuất cho trang có annotation. File sao lưu/gói chuyển vẫn chứa ảnh nguồn, tuyệt đối không chia sẻ file nguồn nếu cần che dữ liệu.
- Lưu trữ fallback không cắt bớt tài liệu; xử lý lỗi lưu và ưu tiên bản lưu mới hơn. Tab Tôi có Sao lưu toàn bộ và Nhập bản sao lưu. Nhập sao lưu thêm tài liệu vào thư mục công việc (không ghi đè); file backup có chứa ảnh gốc, cấu hình, chữ ký đã lưu, cần bảo vệ.
- Bản build v4 đổi tên cache, không xóa cache của ứng dụng khác.

## Hướng dẫn test với văn bản trường học
1. Chọn Quét ngay → Camera gốc · HD; đặt trang trên nền tương phản, đủ 4 mép, camera song song giấy, ánh sáng tán đều.
2. Chọn Hành chính Pro. Nếu còn bóng đổ, thử Khử bóng, hoặc chỉnh cường độ.
3. Kiểm tra nút So với ảnh gốc, phóng to dấu tiếng Việt, số, con dấu và chữ ký. Nếu báo chưa chắc 4 góc, dùng Cắt 4 góc.
4. Xuất tệp → Ultra HD tối đa 300 PPI A4 (mặc định mới). Kiểm tra kích thước và khả năng đọc của PDF.
5. Với tệp PDF đã ký số, giữ bản gốc; không dùng file ghép mới thay thế bản ký số. Mật khẩu hiện tại vẫn là RC4 128-bit cũ, không dùng để bảo vệ dữ liệu nhạy cảm.
6. Kiểm tra thực tế tối thiểu 10 ảnh: nền sáng/tối, bóng tay, chữ mờ, con dấu, chữ ký xanh, giấy nghiêng, biên bản nhiều trang. Nếu camera bị nhòe/lóa mạnh hãy chụp lại.

## Kiểm thử và giới hạn
- `node tests/scan-quality.test.mjs`: 3 trường hợp góc mô phỏng 220 × 180 cho sai số trung bình 0.44px, kiểm tra ảnh trắng không nhận sai, nền sáng/tối và màu đỏ/xanh.
- Kiểm thử Chromium tự động với ảnh mô phỏng 3800 × 4600: giao diện nhập ảnh, bộ lọc, tải PDF A4 (ảnh nhúng 2480 × 3508), DOCX đúng cấu trúc ZIP Office, không lỗi JavaScript trong luồng kiểm tra. Luồng chọn file qua Camera gốc HD đã thử với ảnh mô phỏng; tách PDF vector kiểm tra chữ trích xuất còn nguyên, không chứa ảnh raster.
- Chưa có camera vật lý Android/iOS để đánh giá ImageCapture, tự chụp và chất lượng quang học thật. Chưa đo so sánh với CamScanner. Không đảm bảo phục hồi nét chữ đã mất do rung/mờ.
- Chưa tích hợp mô hình AI segmentation, OpenCV.js, sửa hình học trang sách cong hoàn chỉnh, mã hóa AES-256, tách IndexedDB thành kho từng trang hay xác thực người nhận P2P. Chức năng mật khẩu RC4 được giữ vì tương thích v3 và có cảnh báo. Các tính năng cũ như OCR CDN, HEIC, WebRTC cần thử trên môi trường thực.
- Chức năng che thông tin chỉ nên sử dụng trên bản xuất đã kiểm tra; không coi file gốc/gói backup là đã khử thông tin.
- Kiểm thử: `npm ci`, `npm run build`, `npm run dev`. Script browser `tests/smoke.py` yêu cầu Python Playwright, Pillow, PyMuPDF, Chromium (biến CHROMIUM_PATH) và server HTTP trỏ dist (QVB_URL mặc định http://127.0.0.1:8767/).
