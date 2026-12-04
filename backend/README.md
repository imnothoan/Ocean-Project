# Ocean Project API

Server Node.js Express + PostgreSQL cho app trong `../frontend`. Kế hoạch và tiến trình: [docs/backend](../docs/backend/PLAN.md).

## Chạy cho điện thoại

Từ thư mục gốc dùng `npm run phone`. Muốn chạy riêng API, vào `backend`, chạy `npm ci` rồi `npm start`. Mặc định Express dùng URL và publishable key của dự án BlueCitizen. Auth, phân quyền theo người dùng và ảnh do Supabase quản lý. API dùng được với database đang có bằng khóa công khai của ứng dụng. Mở `http://localhost:4000/api/health` để kiểm tra dự án thực sự đang trả dữ liệu.

## PostgreSQL độc lập cho phát triển

Trong `backend/.env`, chọn `OCEAN_BACKEND=postgres` cho database riêng. Bật Docker Desktop, chạy `npm run db:up` rồi `npm run db:migrate`. Tạo tài khoản người dùng qua app. Chỉ chạy `npm run db:migrate -- --demo` nếu chủ động muốn nạp bộ dữ liệu minh họa vào database dành cho thử nghiệm.

| Lệnh trong backend | Tác dụng |
|---|---|
| `npm run dev` | Mở API và theo dõi thay đổi mã nguồn |
| `npm run db:up` / `npm run db:down` | Bật / tắt PostgreSQL độc lập trong Docker |
| `npm run db:migrate` | Áp dụng migration còn thiếu trên database độc lập |
| `npm run db:reset` | Xóa dữ liệu của database độc lập đang chọn rồi tạo lại |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm test` | Chạy test với `TEST_DATABASE_URL` riêng biệt |

Khi mới tạo Docker volume, tạo database cho bộ kiểm thử bằng `docker compose exec db createdb -U ocean ocean_test`. Đặt `TEST_DATABASE_URL` trong `backend/.env` theo file ví dụ. Bộ kiểm thử dựng lại database này trước mỗi lượt chạy.

## Cấu trúc

```
src/
  app.ts, server.ts   tạo app Express, mở cổng
  hosted/             chuyển yêu cầu của app đến Auth, PostgREST và Storage của Supabase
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

Ở chế độ Supabase mặc định, Express gửi publishable key của dự án cùng phiên của thành viên tới Supabase. Dữ liệu và tệp được kiểm tra quyền trên dự án của lớp. [38 migration của dự án](../supabase/migrations)

Ở chế độ PostgreSQL độc lập, mỗi request chạy trong một transaction đặt `role` (`anon`/`authenticated`) và `request.jwt.claims` theo token. Các policy RLS và hàm SQL (`auth.uid()`) có sẵn từ thiết kế cũ vì vậy vẫn áp dụng nguyên vẹn; route chỉ kiểm tra đầu vào bằng zod.

## Kiểm thử tích hợp

iPhone 11 dùng Express và một bộ Supabase Auth, PostgreSQL, PostgREST và Storage tách riêng trong CI. Android dùng các luồng công khai chỉ đọc trên dự án của lớp. Các bài TypeScript cho PostgreSQL độc lập dùng database test riêng.
