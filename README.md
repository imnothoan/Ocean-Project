# Ocean Project

Dev by: ChatGPT, Gemini, Copilot...

Ứng dụng React Native cho bài tập UX/UI, chuyển từ thiết kế BlueCitizen của tác giả trong Figma. Nhánh hiện tại dùng Expo SDK 58 và có 116 bố cục màn hình riêng cùng 5 trạng thái logo.

Bản dành cho điện thoại có bài kiểm thử Expo Go trên iPhone 11 mô phỏng và Android. Bảng kiểm thử ghi cách mở từng frame và liên kết tới ảnh gốc. Camera, GPS ngoài thực địa và tốc độ Wi-Fi trên máy thật cần nghiệm thu riêng.

Trong luồng báo cáo sinh vật, em có thể tìm theo tên thường hoặc tên khoa học trong thư viện, kiểm tra lại ảnh và chọn có chia sẻ vị trí gần đúng sau khi duyệt hay không. Donate ghi cam kết ủng hộ riêng tư bằng USD. Thành viên xem lại cam kết trong hồ sơ và có thể lưu giấy ghi nhận PDF.

[Xem 116 màn trên iPhone 11 và mở từng frame Figma](docs/implementation/PHONE_REVIEW.pdf) · [Kết quả kiểm thử](docs/implementation/VERIFICATION.md) · [Bảng theo từng màn](docs/implementation/SCREEN_CHECKS.csv)

## Ngôn ngữ trên điện thoại

Mở **Hồ sơ → Cài đặt → Ngôn ngữ ứng dụng** (trong tiếng Anh là **Profile → Settings → App language**). Chọn **Tiếng Việt**, **English** hoặc **Theo ngôn ngữ điện thoại**. Màn đăng nhập cũng có mục **Ngôn ngữ**. Lựa chọn được lưu trên thiết bị cho lần mở sau. Nội dung thành viên đăng và tên địa điểm được giữ theo nguyên bản. Cả 16 hướng dẫn, 3 bài ghi chép của nhóm và thông tin chiến dịch cam kết của lớp đều có bản tiếng Việt và tiếng Anh.

## Chạy bằng Expo Go SDK 58

Bản dựng đã được kiểm tra với Node.js 24.22.3 và npm 11.19.1. Nếu đã có bản sao trên nhánh `main`, chạy `git pull --ff-only origin main` trong thư mục đó.

Nếu mới tải dự án lần đầu, mở terminal trong thư mục muốn lưu rồi chạy các lệnh sau.

```bash
git clone https://github.com/imnothoan/Ocean-Project.git
cd Ocean-Project
```

Trong thư mục dự án, bật server trước (xem mục **Chạy cả server và app** bên dưới), rồi chạy

```bash
cd frontend
npm ci
npm run phone
```

Cài Expo Go tương thích SDK 58 trên điện thoại. Điện thoại và máy tính cần cùng mạng Wi-Fi. Quét QR mới từ terminal. Trong lúc em mở camera, lệnh trên chuẩn bị sẵn gói iOS. Dòng `iOS bundle ready` cho biết máy tính đã chuẩn bị xong gói để gửi sang điện thoại. Nếu Expo Go còn báo SDK 54, dừng Metro cũ và kiểm tra đang mở đúng thư mục đã cập nhật từ `main`.

```bash
npx expo config --type public
```

Giá trị `sdkVersion` của bản này là `58.0.0`. Chỉ cần chạy lại `npm ci` khi dependencies thay đổi. Những lần mở sau, chạy `npm run phone`. Lệnh này giữ bộ nhớ đệm và gửi gói JavaScript rút gọn khi trình diễn trên điện thoại. Khi sửa code và cần Fast Refresh, dùng `npm start`.

Nếu quét QR rồi phải chờ lâu, xem terminal trên máy tính. Khi dòng `iOS Bundled` còn chạy, Metro đang chuẩn bị ứng dụng. Nếu quét xong mà terminal vẫn không hiện yêu cầu iOS, kiểm tra hai máy cùng Wi-Fi và bật quyền **Mạng cục bộ** cho Expo Go trong Cài đặt của iPhone.

Khi logo BlueCitizen đang chạy, chạm **Mở bản đồ** để vào ngay. Nếu điện thoại bật **Giảm chuyển động**, ứng dụng bỏ qua hoạt ảnh mở đầu.

## Cấu trúc thư mục

- `frontend/`: ứng dụng Expo (mã nguồn, assets, test giao diện).
- `backend/`: server Node.js Express + PostgreSQL. `backend/supabase/` giữ schema Supabase cũ để tham khảo.
- `docs/`, `visual-evidence/`, `.github/`: tài liệu, ảnh đối chiếu và CI.

## Mã nguồn hiện tại

- `frontend/App.tsx` mở `frontend/src/features/design/DesignApp.tsx`.
- `frontend/src/features/design/screens` chứa bố cục native theo từng Figma node.
- `frontend/src/features/design/components.tsx` cung cấp các thành phần chữ, hình, trường nhập liệu, liên kết và vùng cuộn.
- Các module `community`, `reports`, `events`, `donations` và `interactions` nối giao diện với hành động và dữ liệu.
- [Danh mục Figma](docs/implementation/FIGMA_SCREEN_INVENTORY.md) liên kết từng màn với component tương ứng và ghi trạng thái nghiệm thu.

## Chạy cả server và app

App lấy dữ liệu từ server Express trong `backend/` (PostgreSQL chạy bằng Docker). Cần Docker Desktop đang bật.

```bash
cd backend
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm run db:up             # PostgreSQL 16, cổng 5433
npm run db:migrate        # tạo bảng + dữ liệu mẫu
npm run dev               # API ở http://localhost:4000
```

Mở terminal thứ hai cho app: `cd frontend`, `npm ci`, rồi `npm run phone` (điện thoại) hoặc `npx expo start --web` (trình duyệt).

App tự tìm server: trên web dùng cùng máy với trang, trên Expo Go dùng địa chỉ LAN của máy chạy Metro, cổng 4000. Muốn chỉ định khác, đặt `EXPO_PUBLIC_API_URL` trong `frontend/.env.local`. Trên điện thoại thật, nếu app báo không kết nối được máy chủ, cho phép Node.js qua Windows Firewall (mạng Private) hoặc mở cổng 4000.

Tài khoản mẫu, mật khẩu `Ocean@123`: `admin@ocean.local` (quản trị, duyệt báo cáo), `demo@ocean.local`, `linh@ocean.local`, `minh@ocean.local`. Quên mật khẩu: mã 6 số in ở terminal đang chạy `npm run dev`. `npm run db:reset` đưa database về dữ liệu mẫu.

Chi tiết: [backend/README.md](backend/README.md), [danh sách API](docs/backend/API.md), [kế hoạch](docs/backend/PLAN.md), [tiến trình](docs/backend/PROGRESS.md).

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
