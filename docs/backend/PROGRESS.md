# Tiến trình backend

Mỗi chặng ghi: ngày, việc đã làm, cách kiểm tra, commit. Để hoàn tác một chặng: `git revert <commit>`.

| Chặng | Trạng thái | Commit | Ghi chú |
|---|---|---|---|
| 0. Plan | Xong 04/12 | 6487921 | Đã duyệt, lựa chọn ở [PLAN.md](PLAN.md) mục 3 |
| 1. Tách thư mục | Xong 04/12 | xem `git log` ("Split the app into frontend and backend folders") | FE vào `frontend/`; `supabase/` và `tests/sql` vào `backend/`. CI chạy trong `frontend/`. Kiểm tra: `npm run typecheck` OK, `npm test` 49/49, `expo export --platform android` OK |
| 2. Khung server + Docker Postgres | Xong 04/12 | xem `git log` ("Start the Express API") | Express 5 + TypeScript (chạy bằng tsx), `pg`, zod, helmet, cors. Docker Compose project `ocean-project`, Postgres 16 cổng 5433, DB `ocean` và `ocean_test`. Hàm `asUser()` đặt `request.jwt.claim.sub` + role trong transaction để RLS hoạt động. Kiểm tra: `tsc` OK, `npm test` 2/2 (`/api/health` 200, 404 JSON) |
| 3. Database (migration + seed) | Xong 04/12 | xem `git log` ("Build the database") | `db/migrations/0000_platform.sql` thay phần Supabase từng lo: role `anon`/`authenticated`/`service_role`, `auth.users`, `auth.uid()`/`auth.jwt()`, bảng refresh token và mã quên mật khẩu, `storage.buckets/objects`. 38 migration cũ chạy nguyên văn. `npm run db:migrate` / `db:reset`. Seed `db/seed/0001_demo.sql`: 4 tài khoản (mật khẩu `Ocean@123`, `admin@ocean.local` là admin), 4 sự kiện, recap, 3 bài đăng, 2 báo cáo, 29 ngày số cân. Kiểm tra: 15/15 script `tests/sql` qua, test RLS (khách, chủ, người khác) qua, tổng 20/20 |
| 4. Auth | Xong 04/12 | xem `git log` ("Sign members in through the API") | API `/api/auth`: `signup`, `login`, `refresh` (xoay vòng refresh token, lưu băm), `logout`, `me`, `recover` (mã 6 số in ra console server), `recover/verify`, `password`. JWT 1 giờ, bcrypt. FE: `frontend/src/lib/api.ts` (client fetch, lưu phiên AsyncStorage, tự refresh, tự tìm IP máy chạy server qua Expo) thay `supabase.auth` trong `DesignApp`, `AuthScreen`, `authService`, `account`. Kiểm tra: backend 26/26 test, FE typecheck OK + 48/48 test, đăng nhập `demo@ocean.local` trên web preview thành công. **Lưu ý tạm thời**: các màn dữ liệu chưa chuyển vẫn gọi Supabase hosted với quyền khách nên báo lỗi quyền cho tới khi chặng 5-10 xong |
| 5. Upload ảnh | Xong 04/12 | xem `git log` ("Keep uploaded photos on the API server") | `/api/storage/:bucket/object` (POST byte ảnh, DELETE), `/list`, `/sign`; `/files/:bucket/<đường dẫn>` phục vụ file (bucket công khai mở, riêng tư cần link ký 1 lần có hạn). File lưu ở `backend/uploads/`, quyền ghi/xóa/đọc vẫn do RLS trên `storage.objects`. Giới hạn 10 MB, chỉ JPEG/PNG/WebP, chặn `..`. FE: `frontend/src/lib/storage.ts` cùng cách gọi `from(bucket).upload/remove/list/createSignedUrl/getPublicUrl`, thay ở 11 file. Kiểm tra: backend 32/32 (gồm ghi vào thư mục người khác bị 403, link ký chỉ cho chủ), FE typecheck + 48/48 |
| 6. Báo cáo + thông báo | Chưa bắt đầu | | |
| 7. Sự kiện | Chưa bắt đầu | | |
| 8. Cộng đồng + hồ sơ | Chưa bắt đầu | | |
| 9. Học tập + gamification | Chưa bắt đầu | | |
| 10. Gây quỹ + tác động | Chưa bắt đầu | | |
| 11. Gỡ Supabase, kiểm tra toàn bộ | Chưa bắt đầu | | |
