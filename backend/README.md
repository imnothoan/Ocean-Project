# Ocean Project API

Server Node.js Express + PostgreSQL cho app trong `../frontend`. Kế hoạch và tiến trình: [docs/backend](../docs/backend/PLAN.md).

## Chạy lần đầu

Cần Node.js 24 và Docker Desktop đang bật.

```bash
cd backend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run db:up             # PostgreSQL 16 ở cổng 5433
npm run db:migrate        # tạo bảng + dữ liệu mẫu
npm run dev               # API ở http://localhost:4000
```

Kiểm tra: mở http://localhost:4000/api/health. Danh sách route: [docs/backend/API.md](../docs/backend/API.md).

Tài khoản mẫu (mật khẩu `Ocean@123`): `admin@ocean.local` (admin), `demo@ocean.local`, `linh@ocean.local`, `minh@ocean.local`.

Quên mật khẩu không gửi email: mã 6 số in ra terminal đang chạy `npm run dev`. File ảnh tải lên nằm ở `uploads/`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy API, tự khởi động lại khi sửa code |
| `npm run db:up` / `db:down` | Bật / tắt PostgreSQL trong Docker |
| `npm run db:migrate` | Chạy migration và seed còn thiếu |
| `npm run db:reset` | Xóa sạch database rồi tạo lại với dữ liệu mẫu |
| `npm test` | Test API với database `ocean_test` |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |

## Cấu trúc

```
src/
  app.ts, server.ts   tạo app Express, mở cổng
  config/             đọc và kiểm tra biến môi trường
  db/                 kết nối PostgreSQL, chạy truy vấn dưới danh nghĩa người dùng
  middleware/         xử lý lỗi, xác thực
  modules/<nhóm>/     route + xử lý cho từng nhóm chức năng
db/migrations/        SQL tạo bảng
db/seed/              dữ liệu mẫu
tests/                test API (Vitest + Supertest)
supabase/             schema Supabase cũ, giữ để tham khảo
```

## Phân quyền

Mỗi request chạy trong một transaction đặt `role` (`anon`/`authenticated`) và `request.jwt.claims` theo token. Các policy RLS và hàm SQL (`auth.uid()`) có sẵn từ thiết kế cũ vì vậy vẫn áp dụng nguyên vẹn; route chỉ kiểm tra đầu vào bằng zod.

## Lưu ý

Bộ test Python trong `frontend/tests/ios` viết cho stack Supabase cũ và chưa chuyển sang API này.
