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

## Chuyển tab và tải dữ liệu sau PR #4

So với `cd05e4a`, bản `2c53755` dùng lại nội dung tab khi dữ liệu, tài khoản, ngôn ngữ và các giá trị nhập vẫn giữ nguyên. Bản đồ và Sự kiện vẫn kiểm tra lại thời gian khi đổi tab. Bản `338e615` nén phản hồi JSON lớn khi điện thoại hỗ trợ. Từ `66ff154`, Metro nạp trước 10 tệp màn hình cho logo và các tab chính. Các màn chi tiết có sẵn trong gói và được khởi tạo khi mở lần đầu.

Đo bằng Chromium ở 414 × 896, CPU giới hạn chậm gấp 3, bật giảm chuyển động. Chạy xen kẽ hai bản với cùng tài khoản trên Supabase thử nghiệm. Mỗi số là trung vị của 8 lần quay lại tab, tính từ cú bấm đến khung hình đầu tiên có nội dung. Kết quả này chỉ dùng để so sánh hai bản trong cùng môi trường.

| Tab đã mở | `cd05e4a` | `2c53755` |
| --- | ---: | ---: |
| Bản đồ | 32 ms | 27 ms |
| Sự kiện | 41 ms | 41 ms |
| Báo cáo | 29 ms | 25 ms |
| Cộng đồng | 85 ms | 48 ms |
| Hồ sơ | 110 ms | 36 ms |

Ở 11 lượt đọc được đối chiếu với và không có gzip, phần thân phản hồi giảm từ 74.844 xuống 19.363 byte. Nội dung JSON sau giải nén giống nhau. Con số này phụ thuộc vào dữ liệu của tài khoản.

Với ảnh gốc khoảng 5 MB, trên mạng thử có thêm độ trễ 55 ms ở phía điện thoại và 105–145 ms ở các dịch vụ, lần đăng nhập đầu vẫn có thể mất khoảng 2 giây để hiện ảnh. Khi máy chủ đã có ảnh thu nhỏ, trung vị ba lượt đăng nhập ở `66ff154` là 724 ms đến lúc giải mã ảnh xong. Khi quay lại Hồ sơ trong cùng phiên, trung vị là 112 ms. Nên đo riêng ba trường hợp này trên máy thật.

Ở một phép đo riêng trên Chromium với CPU chậm gấp 2, trung vị 6 lượt mở mới từ `cd05e4a` đến `66ff154` giảm từ 646 xuống 591 ms để hiện Bản đồ. Khi bấm ngay sau khi vào Sự kiện, lần mở bộ lọc đầu tiên tăng từ 47 lên 69 ms. Cần kiểm tra lại thao tác đó trên điện thoại, nhất là khi danh sách sự kiện đang tải. Các số đo trình duyệt không bao gồm thời gian Expo Go tải gói ứng dụng qua QR.

## Kiểm tra lại khi sửa code

Chỉ chạy các bài kiểm thử có ghi dữ liệu với API và Supabase thử nghiệm cô lập. Dùng cùng địa chỉ `EXPO_PUBLIC_API_URL` cho bản xuất web và các script trong `frontend/tests/web`.

- `phone_loading.py` giữ phản hồi thông báo và huy hiệu để kiểm tra tên và ảnh vẫn hiện. Chuyển tab không được tải lại cùng ảnh. Bài thử còn đối chiếu ảnh gốc với ảnh minh chứng trong lịch sử.
- `phone_performance.py` đếm lượt gọi API qua chín lần chọn tab, đăng bốn ảnh và đọc lại nội dung, thứ tự, dữ liệu ảnh cũng như trạng thái bản nháp.
- `event_chat.py` dùng hai tài khoản, giữ phản hồi đọc tin, xác nhận tin gửi thành công chỉ xuất hiện một lần và kiểm tra lịch sử.
- Bài thử Expo Go trên iPhone 11 lưu ảnh `signed-in-avatar` sau khi khởi động lại. Kiểm tra ảnh trong artifact của lượt chạy GitHub Actions.
