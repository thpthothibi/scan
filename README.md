# Quét Văn Bản Pro V6.1 — Professional Scan
Bản vá hiệu năng, quản lý bộ nhớ, bảo mật chia sẻ và PWA từ V6.0. Giữ bộ lọc bảo toàn mực, OpenCV, camera, nắn cong sách, PDF/Word, OCR, đồ họa chú thích và kho hồ sơ cũ.

## Cài đặt
- Sao lưu mã hóa trước khi nâng cấp; đóng mọi tab V6.0 và bản cũ. Không xóa IndexedDB.
- Giải nén gói Deploy; đưa toàn bộ nội dung lên cùng origin HTTPS (GitHub Pages/Cloudflare Pages) nếu muốn giữ dữ liệu. Cần index.html, sw.js, manifest, icon và **toàn bộ vendor/**; không chỉ tải riêng index.html.
- Nếu dùng máy tính, thử bằng localhost. Không dùng file://.
- Tải trang lần đầu online để cài PWA; tài nguyên OCR và HEIC lưu cache khi sử dụng lần đầu. Sau đó hoạt động offline nếu cache còn đủ. Trong điều kiện thiếu tệp vendor, ứng dụng thông báo lỗi thay vì tải mã từ CDN.

## Các lỗi đã sửa
1. **Kho ảnh**: manifest nhẹ chứa metadata, văn bản OCR, số byte và thumbnail trang đầu; không chuyển tất cả ảnh gốc sang data URL khi khởi động. Manifest V4.1–V6.0 cũ chỉ có khóa trang được đọc tuần tự, không gom tất cả Blob vào RAM, bổ sung metadata không sửa bản ghi ảnh. Mở hồ sơ mới tạo object URL cho Blob; sau khi ghi thành công và đóng hồ sơ, thu hồi object URL không còn sử dụng. Dùng WeakRef theo dõi trang đã lưu, tránh giữ nguồn mạnh ngoài React state. Lưu từng trang thay đổi, duy trì giao dịch kiểm tra revision chống ghi đè tab khác. Khi sao lưu/chia sẻ, chuyển object URL sang ảnh nhúng di động; công cụ PDF đọc từng trang từ kho khi cần. Hình ảnh hồ sơ đang mở vẫn được nạp đầy đủ vào phiên làm việc; không phải phân trang ảnh toàn phần.
2. **Luồng xử lý**: auditMicroInk/auditMultiScaleInk, recoverLocalInk chạy Web Worker. JPEG hậu kiểm giải mã ở OffscreenCanvas trong Worker khi hỗ trợ; fallback chạy theo cách cũ nếu trình duyệt không hỗ trợ. Giữ bảo toàn nét và xác minh PDF; không giảm độ phân giải mặc định. Một số công đoạn hình học/canvas/nén lossless còn chạy trên luồng chính, Worker vẫn cần bộ nhớ pixel. 
3. **OCR**: tái sử dụng Worker theo ngôn ngữ; tuần tự hóa tác vụ, giải phóng sau 30 giây không dùng. Giữ các trang đã đọc khi hủy hoặc lỗi; không chèn thông báo lỗi vào nội dung văn bản. Tesseract 5.1.1, core LSTM 5.1.1 và model vie/eng @1.0.0 đóng gói cục bộ. Giữ chỉ số confidence và soát từ nghi ngờ. HEIC 0.0.4 đóng gói cục bộ. Hai script tải chính ghim SHA-384 SRI; kiểm tra SHA-256 các tài nguyên vendor tại vendor/SHA256SUMS-v61.txt. PDF.js cục bộ không fallback CDN. Các file giấy phép đi kèm.
4. **P2P**: mã phiên sinh từ crypto.getRandomValues, prefix phiên bản mới, mã xác nhận riêng ở máy nhận, nút chấp nhận/từ chối phía gửi. Không gửi dữ liệu chỉ vì có kết nối. Một phiên chỉ gửi một lần; xác nhận nhận từ bên kia mới báo đã nhận. Khung dữ liệu nhận kiểm tra raster data URL. Không đính kèm OCR vào chia sẻ link qua hệ điều hành. Gói .qvb và P2P vẫn chứa ảnh gốc/chữ OCR; cảnh báo rõ, chỉ gửi cho thiết bị đã xác minh mã. Môi giới PeerJS công cộng vẫn cần mạng; không phải xác thực danh tính mật mã đầu-cuối ở tầng ứng dụng. Chia sẻ hồ sơ lớn vẫn cần bộ nhớ cho gói dữ liệu.
5. **PWA**: dọn cache cũ chỉ đúng tiền tố và phạm vi của app, không đụng cache khác hoặc IndexedDB; OCR/HEIC cache theo nhu cầu.
6. **Bảo mật hồ sơ**: giữ AES-256 PDF R6, AES-GCM bản sao lưu và kiểm tra xung đột. Nếu không nạp được lớp che thông tin hoặc chữ ký, dừng kết xuất thay vì bỏ qua và xuất ảnh gốc. Bản scan có lớp chú thích không xuất lớp OCR cũ; ảnh gốc vẫn nằm trong kho và bản sao lưu.
7. **Mã nguồn**: bỏ RC4/MD5 cũ không sử dụng, cập nhật PDF/DOCX creator v6.1, tách hook useDocumentStore quản lý vòng đời lưu/nạp/thu hồi ảnh. App.jsx và các modal còn lớn; chưa tách toàn bộ useExport/useEditorState.

## Kiểm thử
- Các test Node cũ (micro ink, scan ultra, scan quality, safety, vision) chạy lại.
- 200 trang mô phỏng 10 hồ sơ: không có ảnh gốc/processedUrl trong manifest tải lên React state; mở bằng Blob URL; đóng thu hồi URL, xuất PDF từ trang lazy, tạo bản sao lưu portable và giữ metadata.
- 200 trang mô phỏng 300×420 lưu/xuất đủ, sửa một trang chỉ ghi một bản ghi; kiểm tra xung đột tab, hủy PDF và AES-256 đúng/sai mật khẩu.
- OCR tiếng Việt thật trên mẫu chữ tổng hợp "VĂN BẢN HÀNH CHÍNH / HỒ SƠ TRƯỜNG HỌC" đọc đúng hai lần, không gọi CDN; một request Worker. Lần chạy có tác vụ song song khoảng 2,77 s và 1,01 s, không phải benchmark di động.
- P2P dùng mock PeerJS: không gửi khi kết nối hoặc chờ xác nhận, từ chối không gửi, chấp nhận mới gửi, ACK cập nhật trạng thái.
- 3 trang tổng hợp A4 UHD 2480×3508 qua Hành chính Pro: lần chạy gần nhất 25,4 s, 2.175.784 byte, đủ 3 trang, đúng kích thước. V6.0 từng chạy 38,2 s ở môi trường có tác vụ đồng thời khác; không phải phép so sánh kiểm soát.
- Chromium bản deploy nhập ảnh, PDF A4, Word, camera file-input giả lập và tách PDF vector. Kết quả trong log tests/*v61-log.txt.

## Giới hạn / trước khi dùng rộng
- Chưa đo RAM vật lý, camera iOS/Android, chưa nghiệm thu 30–50 trang hành chính có dấu đỏ thật hoặc 200 trang UHD. V6.1 giảm ảnh nạp lúc khởi động và tải công việc UI, không đảm bảo không OOM.
- Một hồ sơ đang mở vẫn giữ nguồn Blob/ảnh mới; PDF lớn, OCR và camera tiêu thụ bộ nhớ. Backup mã hóa và P2P rất lớn có thể cần máy tính. Dữ liệu IndexedDB chưa mã hóa riêng tại chỗ.
- P2P thử bằng mock, chưa kết nối thật qua mạng PeerJS hai thiết bị. Mã 6 số không đảm bảo danh tính; xác nhận trực tiếp, không gửi hồ sơ mật qua phiên lạ.
- OCR mẫu tổng hợp không chứng minh độ chính xác trên hồ sơ thực. Dùng ảnh gốc HD và kiểm tra con dấu/chữ ký/chữ nhỏ trước xuất. Không thể phục hồi thông tin đã bị lóa hoặc nhòe mất.
- Thư mục vendor lớn hơn vì OCR/HEIC cục bộ; PWA chỉ cache các bộ này theo nhu cầu. Chữ ký số PDF gốc không được giữ khi tạo tệp PDF mới.

## Phát triển
npm ci
npm run build
npm run dev -- --host 127.0.0.1 --port 8772
Các test Node tests/*.test.mjs; test Python Playwright, Chromium, Pillow, PyMuPDF với CHROMIUM_PATH và QVB_URL; qa.html và qa-share.html chỉ cho phát triển, không đưa lên hosting.
- Bài thử manifest V6.0 mô phỏng: ảnh gốc giữ nguyên từng byte, không ghi lại trang khi nâng cấp metadata; kiểm tra fail-closed khi lớp che thông tin bị lỗi.
- PWA môi trường production: cache V6.0 cùng phạm vi được xóa, cache phạm vi khác giữ nguyên; tải lại dashboard rồi mở ảnh blob, đóng, sao lưu đầy đủ thành công. Smoke test production cuối không ghi nhận JavaScript error trong luồng kiểm thử.
