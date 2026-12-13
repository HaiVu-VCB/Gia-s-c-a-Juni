# Thái Sơn Edu – môn Toán tư duy (bản học thử)

App học Toán tư duy kiểu đi từng bậc cho lớp 1–9, chạy trên điện thoại, miễn phí.

- Link: https://haivu-vcb.github.io/Gia-s-c-a-Juni/toan/  (thêm `?thu=1` để mở khóa mọi bậc khi xem thử)
- 32 kỹ năng chia 6 chương (Số và phép tính, Dãy số, Số học, Toán có lời văn, Hình học, Tổ hợp và logic). Khung chủ đề lấy theo tần suất các kì thi Toán tư duy; **mọi câu hỏi do máy tự tạo mới** (`gen.js`), không chép đề thi hay sách nào.
- Mỗi kỹ năng 3 vương miện = 3 mức khó. Đúng ngay lần đầu từ 60% thì lên vương miện và mở bậc tiếp theo. Câu sai hiện lời giải và cho làm lại một câu tương tự cuối bài.
- XP, chuỗi ngày, mục tiêu 50 XP/ngày, ôn tập trộn.
- Quyền riêng tư: chỉ biệt danh, dữ liệu lưu trên máy (localStorage), không gửi đi đâu.

## Lớp học cho thầy cô
- Trang thầy cô: `giao-vien.html` (tạo lớp, PIN, link mời `?vao=MÃ`, bảng điểm, kỹ năng cả lớp, giao bài, tải CSV).
- Máy chủ: `apps-script.gs` gắn với một Google Sheet (tabs Classes, Students, Results, Assign). Chạy `setup()`, triển khai Web app (Execute as Me, Anyone), dán URL vào `config.js`. Để trống thì app chạy như cũ, không có lớp.
- Học sinh chỉ gửi biệt danh, mã ngẫu nhiên và kết quả bài. Kết quả chưa gửi được thì xếp hàng trên máy và gửi lại khi có mạng.

## Cài lên điện thoại
- `manifest.json` + `sw.js`: cài được như app (Android: Cài đặt ứng dụng; iPhone: Chia sẻ → Thêm vào MH chính), học được khi mất mạng. Đổi `VERSION` trong `sw.js` khi cập nhật.
