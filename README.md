# Ocean Project

Dev by: ChatGPT, Gemini, Copilot...

Ứng dụng React Native cho bài tập UX/UI, chuyển từ thiết kế BlueCitizen của tác giả trong Figma. Nhánh hiện tại dùng Expo SDK 58 và có 116 bố cục màn hình riêng cùng 5 trạng thái logo.

Bản dành cho điện thoại có bài kiểm thử Expo Go trên iPhone 11 mô phỏng và Android. Bảng kiểm thử ghi cách mở từng frame và liên kết tới ảnh gốc. Camera, GPS ngoài thực địa và tốc độ Wi-Fi trên máy thật cần nghiệm thu riêng.

Trong luồng báo cáo sinh vật, em có thể tìm theo tên thường hoặc tên khoa học trong thư viện, kiểm tra lại ảnh và chọn có chia sẻ vị trí gần đúng sau khi duyệt hay không. Donate ghi cam kết ủng hộ riêng tư bằng USD. Thành viên xem lại cam kết trong hồ sơ và có thể lưu giấy ghi nhận PDF.

[Thẻ hồ sơ trước đây](docs/implementation/PROFILE_CARD.png) · **[Xem 15 ảnh đăng nhập, hồ sơ và huy hiệu](docs/implementation/ACCOUNT_PROFILE.pdf)** · [Kết quả kiểm thử](docs/implementation/VERIFICATION.md) · [21 ảnh từ đợt trước](docs/implementation/PHONE_FEEDBACK.pdf)

Trong **Hồ sơ**, chạm ảnh đại diện hoặc nút bút chì để **Sửa hồ sơ**. Chạm thanh XP để xem cấp độ. Ba mục **Điểm xanh**, **Chuỗi ngày** và **Xếp hạng** lần lượt mở lịch sử điểm, nhiệm vụ hôm nay và bảng xếp hạng. Nút xuất dữ liệu nằm cạnh chuông thông báo. Để đăng xuất, vào **Sửa hồ sơ**, cuộn xuống dưới **Lưu thay đổi** rồi chọn **Đăng xuất** và xác nhận.

Chạm lại tab đang chọn để trở về màn hình gốc của tab. Nếu đã ở màn hình gốc, chạm lại để cuộn lên đầu. Trong **Báo cáo → Xem báo cáo của tôi**, chạm vào một trạng thái để lọc danh sách. Với sự kiện mình tạo, mở **Quản lý sự kiện → Sửa sự kiện** để cập nhật các vật dụng cần chuẩn bị.

Bản đối chiếu trước đợt sửa giao diện này gồm [116 màn trên iPhone 11 và liên kết Figma](docs/implementation/PHONE_REVIEW.pdf) cùng [bảng theo từng màn](docs/implementation/SCREEN_CHECKS.csv).

## Cộng đồng và hành trình đóng góp

[Community & Gamification trong High Fidelity 2.0](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/Hoan---OP---GPT-Code?node-id=7845-366) giúp người mới bắt đầu bằng một việc cụ thể trước chuyến đi biển, tìm nhóm cùng làm và xem đóng góp của mình được ghi nhận như thế nào.

1. Vào **Hồ sơ → Xem hướng dẫn**. Mở **Đi biển ít rác** rồi chọn **Lưu hướng dẫn**. Khi quay lại, chạm biểu tượng đánh dấu trang cạnh ô tìm kiếm để xem bài đã lưu.
2. Từ **Sống xanh**, tìm mục **Cùng thực hiện** để xem nhóm dọn biển. Sau khi tham gia, bạn có thể đăng bài vào nhóm và xem bài mới ở **Cộng đồng → Đang theo dõi**. Kiểm tra tên nhóm dưới tên mình trước khi đăng. Bài trong nhóm được hiển thị công khai.
3. Trong **Phân loại rác**, chọn chai nhựa, đánh dấu các bước chuẩn bị rồi thử phân loại. Câu trả lời đúng đầu tiên trong ngày được 10 XP. Chọn **Lịch sử điểm** để đối chiếu. Ngày mới bắt đầu lúc 0 giờ Việt Nam.
4. Cấp độ được tính từ XP tích lũy. Đổi quà của lớp trừ 300 điểm xanh và giữ nguyên XP. Mỗi thành viên được đổi một lần trong 7 ngày. Có thể mở lại mã nhận quà từ giao dịch tương ứng trong **Lịch sử điểm**.

### Đối chiếu ứng dụng với Figma

Khi chỉnh phần đầu trang, đối chiếu với [màn Sự kiện trong mã nguồn](frontend/src/features/design/screens/EventsHomeScreen.tsx). Bảng tin, Nhóm và Hồ sơ dùng chung [BrandHeader](frontend/src/features/design/ScreenHeader.tsx) và [chữ BlueCitizen](frontend/src/theme/Wordmark.tsx). Ô tìm kiếm nằm cố định khi cuộn Bảng tin và Nhóm. Mỗi bài viết hiển thị tác giả, nội dung, ảnh nếu có, rồi đến các nút tương tác.

[Bảng tin](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/Hoan---OP---GPT-Code?node-id=7839-2) · [Hồ sơ](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/Hoan---OP---GPT-Code?node-id=7850-843) · [Kiến thức](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/Hoan---OP---GPT-Code?node-id=7850-1283)

Khi sửa một màn trong phần này, cập nhật cả nội dung và tương tác trong khung tương ứng trên **High Fidelity 2.0**. Giữ ID khung để liên kết và đường dẫn prototype vẫn hoạt động. Thay các lớp cũ, kiểm tra cả trạng thái phụ như bảng chia sẻ và xác nhận đổi quà, rồi thử lại thao tác trên điện thoại. Dữ liệu minh họa trong Figma chỉ dùng để trình bày. Ứng dụng đọc dữ liệu của người dùng từ Supabase.

## Tài khoản và thông tin công khai

Đăng ký bằng email và mật khẩu. Bạn có thể nhập tên hiển thị ngay lúc tạo tài khoản hoặc thêm sau trong **Hồ sơ → Sửa hồ sơ**. Tại đây bạn cũng có thể xem trước ảnh, đổi tên người dùng, cập nhật địa điểm, giới thiệu và sở thích.

Mở **Hồ sơ → Hành trình của bạn → Thành tựu và huy hiệu** để xem cả 24 huy hiệu. Sở thích đã chọn và huy hiệu từ bài đăng công khai hiện trên trang thành viên mà người khác xem. Nếu bạn tham gia bảng xếp hạng và có điểm, trang đó còn hiển thị huy hiệu đầu tiên từ điểm tích lũy. Ảnh hồ sơ nằm trong kho riêng. Người khác thấy chữ cái đầu của tên bạn.

## Ngôn ngữ trên điện thoại

Mở **Hồ sơ → Cài đặt → Ngôn ngữ ứng dụng** (trong tiếng Anh là **Profile → Settings → App language**). Chọn **Tiếng Việt**, **English** hoặc **Theo ngôn ngữ điện thoại**. Màn đăng nhập và đăng ký dùng ngôn ngữ đã chọn. Bạn có thể đổi ngôn ngữ từ Hồ sơ cả khi chưa đăng nhập. Lựa chọn được lưu trên thiết bị cho lần mở sau. Nội dung thành viên đăng và tên địa điểm được giữ theo nguyên bản. Cả 16 hướng dẫn, 3 bài ghi chép của nhóm và thông tin chiến dịch cam kết của lớp đều có bản tiếng Việt và tiếng Anh.

## Chạy bằng Expo Go SDK 58

Bản dựng đã được kiểm tra với Node.js 24.22.3 và npm 11.19.1. Nếu đã có bản sao, lưu các thay đổi đang làm rồi cập nhật nhánh chính.

```bash
git fetch origin
git switch main
git pull --ff-only origin main
```

Nếu mới tải dự án lần đầu, mở terminal trong thư mục muốn lưu rồi chạy các lệnh sau.

```bash
git clone https://github.com/imnothoan/Ocean-Project.git
cd Ocean-Project
```

Trong thư mục gốc của repo, chạy

```bash
npm run phone
```

Laptop chạy Express và Expo. API đọc dữ liệu từ dự án Supabase `eennwumflulpfhcfzupe` qua HTTPS bằng quyền của người đang đăng nhập. Tài khoản, bài viết, XP và ảnh tiếp tục lưu trong dự án này. Lần đầu lệnh cài dependencies. Những lần sau lệnh dùng lại dependencies và bộ nhớ đệm Metro.

Kết nối iPhone và laptop cùng Wi-Fi có internet, mở Expo Go SDK 58 rồi quét QR từ terminal. Dòng `API ready` cho biết API đã đọc được database. Dòng `iOS bundle ready` cho biết laptop đã chuẩn bị gói ứng dụng. Giữ terminal mở trong lúc trình bài.

Nếu iPhone chưa tải được, bật quyền **Mạng cục bộ** của Expo Go. Trên mạng riêng của laptop, cho phép Node.js nhận kết nối ở cổng 8081 (Expo) và 4000 (API). Nếu QR mở được mà phần dữ liệu báo lỗi, trên Safari của iPhone mở `http://<IP Wi-Fi của laptop>:4000/api/health`. Trường `origin` hiển thị địa chỉ Supabase của lớp. Có thể đổi cổng API trong `backend/.env` và chạy lại lệnh trên.

Khi logo BlueCitizen đang chạy, chạm **Mở bản đồ** để vào ngay. Nếu điện thoại bật **Giảm chuyển động**, ứng dụng bỏ qua hoạt ảnh mở đầu.

## Cấu trúc thư mục

- `frontend/`: ứng dụng Expo (mã nguồn, assets, test giao diện).
- `backend/`: API Express nối tới Supabase. Thư mục `supabase/` ở gốc chứa lịch sử migration của dự án thật.
- `docs/`, `visual-evidence/`, `.github/`: tài liệu, ảnh đối chiếu và CI.

## Mã nguồn hiện tại

- `frontend/App.tsx` mở `frontend/src/features/design/DesignApp.tsx`.
- `frontend/src/features/design/screens` chứa bố cục native theo từng Figma node.
- `frontend/src/features/design/components.tsx` cung cấp các thành phần chữ, hình, trường nhập liệu, liên kết và vùng cuộn.
- Các module `community`, `reports`, `events`, `donations` và `interactions` nối giao diện với hành động và dữ liệu.
- [Danh mục Figma](docs/implementation/FIGMA_SCREEN_INVENTORY.md) liên kết từng màn với component tương ứng và ghi trạng thái nghiệm thu.

## Chạy cả server và app

Lệnh ở thư mục gốc tự mở cả hai tiến trình. Để phát triển bằng hai terminal, chạy `npm ci && npm start` trong `backend/`, sau đó chạy `npm ci && npm run phone` trong `frontend/`. Lúc sửa giao diện và cần Fast Refresh, chạy `npm start` trong `frontend/`.

Cấu hình mặc định dùng Supabase Auth, PostgreSQL với RLS và Supabase Storage của dự án. Đăng ký và đăng nhập dùng email cùng mật khẩu. Khôi phục mật khẩu dùng email của tài khoản. Phần Donate chỉ ghi cam kết. PostgreSQL qua Docker trong PR dành cho việc phát triển độc lập và kiểm thử riêng, xem [hướng dẫn backend](backend/README.md) và [danh sách API](docs/backend/API.md).

## Kiểm tra

```bash
cd backend
npm run typecheck
npm test                  # cần database Docker đang chạy
cd ..
cd frontend
npm run typecheck
npm test
npx expo-doctor
npx expo export --platform ios --output-dir /tmp/ocean-ios-check
npx expo export --platform android --output-dir /tmp/ocean-android-check
```

Các phiên bản, nguồn dữ liệu và những thao tác còn cần thử trên điện thoại được ghi trong [kết quả kiểm thử](docs/implementation/VERIFICATION.md).
