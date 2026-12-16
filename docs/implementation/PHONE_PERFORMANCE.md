# Kiểm tra tốc độ BlueCitizen trên điện thoại

## Chạy bản mới

Tắt terminal cũ bằng Ctrl+C. Từ thư mục gốc của dự án trên laptop, chạy

```bash
git pull --ff-only origin main
npm run phone
```

Đợi `API ready` và `iOS bundle ready`. Mở Expo Go SDK 58 trên điện thoại cùng Wi-Fi rồi quét mã mới. Lần đầu cập nhật, npm cài thêm thư viện xử lý ảnh trên laptop. Giữ terminal chạy trong lúc sử dụng. Nếu chạy Express riêng, khởi động lại cả Express vì app mới dùng đường dẫn lấy ảnh thu nhỏ.

## Kết quả ngày 16/12/2026

So sánh `c048d70` với `70aa757`. Mỗi dòng là trung vị của ba lượt. Mỗi cặp dùng cùng tài khoản, ảnh PNG 6.354.463 byte và bài viết trong Supabase cô lập. Bài thử dùng bản xuất web của Expo trong Chromium, khung nhìn 414 × 896, độ trễ mạng từ trình duyệt 55 ms, tốc độ tải xuống 5 MB/s. Máy chủ thử nghiệm thêm độ trễ ở đường đến Auth, REST và Storage, đồng thời làm chậm thông báo. Thời gian tính từ thao tác chọn tab, gồm cả việc vẽ nội dung. Tốc độ trên iPhone thật phụ thuộc mạng và thiết bị.

| Thao tác | Trước | Sau |
| --- | ---: | ---: |
| Mở Hồ sơ 0,3 giây sau khi vào Bản đồ, đợi hiện tên | 2.076 ms | 261 ms |
| Cùng lượt trên, đợi ảnh đại diện tải xong | 4.915 ms | 1.688 ms |
| Mở Hồ sơ sau 3,1 giây ở Bản đồ, đợi ảnh | 4.642 ms | 272 ms |
| Từ Hồ sơ ở lượt đầu chuyển sang Cộng đồng, đợi nội dung bài | 1.007 ms | 261 ms |

Với ảnh thử trên, một phản hồi ảnh đại diện cho điện thoại chiếm 26.041 byte, gồm cả phần JSON. Express vẫn có thể cần tải toàn bộ ảnh cũ từ Storage lần đầu. Ảnh riêng tư được kiểm tra quyền bằng phiên của người xem. Khi chuyển tab, app tận dụng ảnh đã tải trong bộ nhớ của phiên. Ảnh báo cáo gốc vẫn được giữ để xem chi tiết.

Đo riêng khi gõ 58 ký tự với CPU Chromium giới hạn ở mức chậm gấp bốn lần. Trung vị của ba lần đo từ sự kiện nhập đến callback khung hình tiếp theo giảm từ 58 xuống 7 ms trong nhóm có 46 tin nhắn. Khi soạn bài có bốn ảnh, thay đổi ở `6c1b770` giảm chỉ số này từ 32 xuống 8 ms. Chỉ số này không đo thời gian máy chủ lưu bài.

## Kiểm tra lại khi sửa code

Chỉ chạy các bài kiểm thử có ghi dữ liệu với API và Supabase thử nghiệm cô lập. Dùng cùng địa chỉ `EXPO_PUBLIC_API_URL` cho bản xuất web và các script trong `frontend/tests/web`.

- `phone_loading.py` giữ phản hồi thông báo và huy hiệu để kiểm tra tên và ảnh vẫn hiện. Chuyển tab không được tải lại cùng ảnh. Bài thử còn đối chiếu ảnh gốc với ảnh minh chứng trong lịch sử.
- `phone_performance.py` đếm lượt gọi API qua chín lần chọn tab, đăng bốn ảnh và đọc lại nội dung, thứ tự, dữ liệu ảnh cũng như trạng thái bản nháp.
- `event_chat.py` dùng hai tài khoản, giữ phản hồi đọc tin, xác nhận tin gửi thành công chỉ xuất hiện một lần và kiểm tra lịch sử.
- Bài thử Expo Go trên iPhone 11 lưu ảnh `signed-in-avatar` sau khi khởi động lại. Kiểm tra ảnh trong artifact của lượt chạy GitHub Actions.
