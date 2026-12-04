# Ocean Project API

Server Node.js Express + PostgreSQL cho app trong `../frontend`. Kế hoạch và tiến trình: [docs/backend](../docs/backend/PLAN.md).

## Chạy lần đầu

Cần Node.js 24 và Docker Desktop đang bật.

```bash
cd backend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run db:up             # PostgreSQL 16 ở cổng 5433
npm run dev               # API ở http://localhost:4000
```

Kiểm tra: mở http://localhost:4000/api/health.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy API, tự khởi động lại khi sửa code |
| `npm run db:up` / `db:down` | Bật / tắt PostgreSQL trong Docker |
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
supabase/             schema Supabase cũ, nguồn để chuyển đổi
```
