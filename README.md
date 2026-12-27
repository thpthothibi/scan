# Quét Văn Bản Pro V4.2 — SafeScan HD
Nâng cấp trực tiếp từ V4.1, ưu tiên chất lượng tài liệu hành chính và scan bằng camera. Giữ luồng quản lý hồ sơ, chỉnh trang, OCR, ảnh/PDF/Word, ghép/tách PDF và các tiện ích hiện có.



## Rà soát V4.1 và sửa lỗi V4.2
| Mức | Điểm yếu đã tìm thấy | Khắc phục |
|---|---|---|
| P0 | Bộ lọc Tự động/Đậm mực cũ và Tiết kiệm mực có thể xóa nét nhạt | Bộ lọc thích ứng cục bộ; kiểm tra tương phản nét trước/sau, nếu nguy cơ mất nét lớn thì dùng Chữ mờ hoặc ảnh gốc. |
| P0 | Chụp 1 chạm có thể tải PDF trắng xóa; xuất hồ sơ chưa rà soát | Tắt tự tải PDF với ảnh có cảnh báo nghiêm trọng; xác nhận trước khi xuất hồ sơ có trang nghi ngờ; vẫn lưu ảnh gốc. |
| P0 | Hai tab dùng bản dữ liệu khác nhau có thể ghi đè | Đọc manifest/trang trong cùng giao dịch, đối chiếu revision khi ghi, từ chối ghi đè bản mới; cảnh báo đỏ và nhắc sao lưu trước khi đóng. |
| P1 | Tự chụp lặp lại khi giấy vẫn ở nguyên vị trí | Khóa cảnh đã chụp, chỉ mở lại sau khi cảnh thay đổi hoặc mất nhận diện 2 khung; nút Tự chụp cho phép mở khóa thủ công. |
| P1 | PDF ảnh nguồn nhỏ được render lên độ phân giải lớn tạo ấn tượng HD sai | Nhận diện trường hợp một ảnh phủ trang, không có nội dung vector, tránh nội suy, báo ảnh nguồn có độ phân giải thấp. |
| P1 | PDF nhiều trang không hủy được | Hủy an toàn trong xử lý tuần tự; không xuất file dở, không thay đổi tài liệu gốc. |
| P1 | PWA ưu tiên cache cũ, cache GET ngoài phạm vi | Navigation ưu tiên mạng, cache offline phiên bản theo scope và danh sách tài nguyên, không cache tài nguyên ngoài phạm vi. |
| P2 | Canvas tạm và PDF.js có thể giữ bộ nhớ | Giải phóng canvas đã dùng, cleanup từng trang và destroy PDF khi nhập xong. |

### Nghiệm thu V4.2
- Bộ đánh giá tương phản phát hiện 100% nét thử bị mất trong ảnh trắng; test browser dùng bộ lọc Tiết kiệm mực gây mất 5760/5760 điểm nét mẫu. Tự dùng Chữ mờ, độ tương phản nét trước lọc 14 mức, sau cứu 34 mức. Đây là bài thử tổng hợp, không phải toàn bộ ảnh thực tế.
- Hai tab cùng origin: tab thứ hai bị từ chối ghi dữ liệu đã cũ; bản mới không bị ghi đè.
- PDF đang tạo hủy thành công; không trả tệp dở.
- Kiểm thử nhận diện 10 cảnh tổng hợp, mã hóa sao lưu, mesh sách; xuất PDF 200 trang tổng hợp 300×420, AES-256 R6 và PDF thực trắng xóa; kiểm thử trình duyệt nhập ảnh 3800×4600, PDF A4 2480×3508, DOCX, camera file-input giả lập và PDF vector.
- Tự chụp chống trùng dùng heuristic cảnh, chưa nghiệm thu camera thật; nếu đổi trang giống nhau, đưa giấy ra khỏi khung hoặc tắt/bật Tự chụp. Kiểm tra nét sau lọc chỉ áp dụng khi hình học giữ nguyên, không áp dụng cho chế độ nắn cong sách.
- IndexedDB giữ chung kho V4.1; đóng mọi tab bản cũ trước khi cập nhật. Bảo vệ ghi đè được kiểm thử giữa hai tab V4.2; tab V4.1 chưa có khóa revision. Không xóa dữ liệu website.
- Dữ liệu còn trên thiết bị dưới dạng bản ghi IndexedDB không mã hóa riêng; dùng sao lưu mã hóa, bảo vệ thiết bị. Dung lượng phụ thuộc bộ nhớ trình duyệt. 200 trang HD trên camera thật/chạy iPhone chưa kiểm thử.
- Không có thuật toán khôi phục chữ đã bị camera xóa trắng. Cần chụp lại bản thật và đánh giá bằng các tài liệu thực tế. Không bảo đảm tương đương CamScanner.

## Triển khai và sử dụng
- Bản Deploy.zip: giải nén và đưa **toàn bộ** nội dung lên GitHub Pages/Cloudflare Pages (HTTPS). Không chỉ thay index.html: cần cả vendor/, manifest.webmanifest, sw.js, icon.svg.
- Mở dist/index.html trực tiếp có thể dùng chỉnh ảnh, nhưng camera, OpenCV Worker, PWA, PDF nhập và mã hóa có giới hạn. Dùng HTTPS hoặc localhost để trải nghiệm đầy đủ.
- Sao lưu tất cả hồ sơ trước khi cập nhật; cập nhật cùng origin nếu muốn chuyển dữ liệu IndexedDB V4.0. V4.2 tiếp tục dùng kho V4.1 và giữ kho V4.0, không xóa bản cũ. Tránh xóa dữ liệu trình duyệt.
- Android/Chrome/Edge: cấp quyền camera; ưu tiên chụp ảnh tĩnh độ phân giải cao (ImageCapture nếu được hỗ trợ). iPhone/Safari hoặc khi camera trực tiếp chỉ có khung video: bấm Camera gốc · HD.
- Khi ảnh trắng xóa: so với ảnh gốc, đổi bộ lọc Chữ mờ · chống trắng xóa; giảm phơi sáng bằng EV nếu thiết bị hỗ trợ; tránh đèn phản chiếu và chụp lại nếu nguồn mất chi tiết. Không có thuật toán phục hồi chính xác chữ không còn trong ảnh.
- Chọn Hành chính Pro cho tài liệu có dấu đỏ/chữ ký; dùng Khử bóng đổ khi cần; kiểm tra cắt bốn góc, xoay, so sánh ảnh gốc. Kiểm tra các số, dấu tiếng Việt, chữ ký và con dấu trước khi xuất.
- PDF A4 Ultra HD tối đa 300 PPI (2480×3508 nếu ảnh nguồn đủ nét và lớn). Không nội suy để giả độ nét. Dung lượng tùy nội dung.
- OCR tiếng Việt cần mạng tải Tesseract.js và dữ liệu ngôn ngữ; HEIC và chia sẻ không dây có thể cần dịch vụ ngoài. Xử lý ảnh và nhận diện giấy OpenCV chạy tại máy, không gửi ảnh đến AI bên ngoài.

## Nâng cấp V4.1
1. OpenCV.js đóng gói cục bộ, chạy qua Worker; đa ngưỡng Canny/Otsu, đánh giá contour, đa giác/hull, mức hỗ trợ cạnh, nhiều hướng. Mô hình phân loại điểm ảnh ML nhỏ bổ trợ nhận diện giấy, huấn luyện với dữ liệu mô phỏng, không phải AI neural thương mại. Khi thiếu tin cậy, không tự cắt; dùng cắt thủ công.
2. Chất lượng ảnh đánh giá trong vùng giấy, ưu tiên gradient nét chữ thay vì độ nét nền; cảnh báo thiếu sáng, trắng xóa, lóa, nhòe, chuyển động; tự chụp khi đủ tin cậy. Giảm phơi sáng tùy khả năng camera.
3. Chuẩn hóa sáng cục bộ nhận biết biên bóng, hạn chế khuếch đại quá mức; bảo toàn mực màu, bảo vệ tương phản của nét chữ nhạt; bộ lọc Chữ mờ · chống trắng xóa. Luôn giữ ảnh gốc.
4. Làm phẳng hình học trang sách dựa trên đường chữ, chỉ áp dụng mesh khi đủ tin cậy; thử nghiệm, chưa thay thế máy scan sách. 
5. Worker xử lý tái sử dụng, thực hiện tuần tự, giải phóng canvas tạm; PDF có tiến độ, lưu từng trang theo giao dịch IndexedDB riêng biệt, không ghi lại trang không đổi, lưu nháp phiên scan.
6. Nén ảnh theo nội dung, JPEG thích ứng, ảnh đen-trắng thực sự có đường nén bit lossless nếu phù hợp; giữ mức chất lượng tối đa đã chọn. 
7. PDF có mật khẩu AES-256 R6 trên HTTPS/localhost (Web Crypto). Sao lưu mã hóa AES-GCM + PBKDF2 600.000 vòng, kiểm tra sai mật khẩu và sửa đổi. File backup không mã hóa chứa ảnh nguồn và chữ ký. IndexedDB thông thường không được mã hóa riêng; quản lý bảo mật thiết bị và trình duyệt.
8. Duy trì xuất Word DOCX, OCR, cắt xoay, bố trí CCCD, ký/chú thích, ghép/tách PDF nguyên bản qua pdf-lib. Không bảo toàn chữ ký số khi tạo PDF mới. File sao lưu vẫn có dữ liệu gốc; không dùng để chia sẻ thông tin đã che.
9. PWA đổi cache V4.2, đồng bộ tài nguyên OpenCV cục bộ. Nếu trình duyệt còn giao diện cũ, tải lại sau khi cập nhật, không xóa dữ liệu lưu trữ.

## Kiểm thử và mức độ sẵn sàng
- 10 tình huống nhận diện giấy tổng hợp: 8/8 kịch bản có đủ giấy nhận đúng, sai số góc trung bình từng trường hợp 0–1,41 px (400×300); 2/2 trường hợp thiếu mép hoặc không có giấy được từ chối.
- Chống trắng xóa: cảnh báo ảnh mô phỏng trắng xóa; nét mực nhạt có độ tương phản 12 mức trước lọc, 28 mức sau lọc trong bài thử. Xuất hiện cảnh báo và tự chọn filter chữ mờ khi nhập PDF thực tế có hiện tượng trắng xóa (dữ liệu riêng không kèm trong gói).
- Mesh sách mô phỏng và mã hóa sao lưu: test đạt; kiểm tra đúng/sai mật khẩu và tệp bị sửa.
- Chromium qua HTTP: OpenCV thực chạy trong Worker; nhập ảnh 3800×4600, xuất PDF A4 2480×3508, DOCX, đường nhập ảnh camera gốc giả lập, tách PDF vector; không lỗi JavaScript ghi nhận trong bài thử.
- Kiểm thử 200 trang tổng hợp 300×420 px: lưu 200 trang, chỉnh một trang chỉ ghi một bản ghi, tải lại đủ 200 trang, xuất PDF đủ 200 trang. Kiểm tra bằng PyMuPDF PDF mã hóa AES-256 R6, xác thực đúng/sai mật khẩu.
- Model ML thử trên dữ liệu mô phỏng; chưa có bộ ảnh thực độc lập đa thiết bị. Không khẳng định độ chính xác ngoài thực tế.
- Chưa thử camera vật lý Android/iPhone, xác thực OCR thực tế hoặc 200 trang HD liên tục trên điện thoại yếu; không cam kết ngang CamScanner. Nên nghiệm thu với 30–50 ảnh thực (dấu, chữ nhỏ, nền phức tạp, bóng, nghiêng, lóa, sách), sau đó thử 100–200 trang trên thiết bị mục tiêu. Khoảng trống này không được coi là đã kiểm thử.
- Mẫu PDF lỗi đã nhận: khoảng 98,8% pixel xám >=250 ở bản render; ảnh nội nhúng 877×1240 và không có lớp text. Không thể kết luận chắc chắn nguyên nhân ở camera hay bộ lọc từ PDF đã xử lý.

## Mã nguồn / build
```
npm ci
npm run build
npm run dev -- --host 127.0.0.1 --port 8772
```
Thư mục dist/ là sản phẩm build. Node: chạy `node tests/scan-quality.test.mjs` và `node tests/vision-v41.test.mjs`. Bài thử trình duyệt dùng Python, Playwright, Pillow và PyMuPDF cùng Chromium; đặt CHROMIUM_PATH, QVB_URL tùy máy. Bài thử batch dùng qa.html, Vite port 8772. Chỉ qa.html ở mã nguồn phát triển, không có trong bản deploy. Model tái huấn luyện bằng tests/train-paper-model.mjs. Mã nguồn và logs được cung cấp trong bản đầy đủ.
