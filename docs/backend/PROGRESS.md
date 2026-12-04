# Tiến trình backend

Mỗi chặng ghi: ngày, việc đã làm, cách kiểm tra, commit. Để hoàn tác một chặng: `git revert <commit>`.

| Chặng | Trạng thái | Commit | Ghi chú |
|---|---|---|---|
| 0. Plan | Xong 04/12 | 6487921 | Đã duyệt, lựa chọn ở [PLAN.md](PLAN.md) mục 3 |
| 1. Tách thư mục | Xong 04/12 | xem `git log` ("Split the app into frontend and backend folders") | FE vào `frontend/`; `supabase/` và `tests/sql` vào `backend/`. CI chạy trong `frontend/`. Kiểm tra: `npm run typecheck` OK, `npm test` 49/49, `expo export --platform android` OK |
| 2. Khung server + Docker Postgres | Xong 04/12 | xem `git log` ("Start the Express API") | Express 5 + TypeScript (chạy bằng tsx), `pg`, zod, helmet, cors. Docker Compose project `ocean-project`, Postgres 16 cổng 5433, DB `ocean` và `ocean_test`. Hàm `asUser()` đặt `request.jwt.claim.sub` + role trong transaction để RLS hoạt động. Kiểm tra: `tsc` OK, `npm test` 2/2 (`/api/health` 200, 404 JSON) |
| 3. Database (migration + seed) | Chưa bắt đầu | | |
| 4. Auth | Chưa bắt đầu | | |
| 5. Upload ảnh | Chưa bắt đầu | | |
| 6. Báo cáo + thông báo | Chưa bắt đầu | | |
| 7. Sự kiện | Chưa bắt đầu | | |
| 8. Cộng đồng + hồ sơ | Chưa bắt đầu | | |
| 9. Học tập + gamification | Chưa bắt đầu | | |
| 10. Gây quỹ + tác động | Chưa bắt đầu | | |
| 11. Gỡ Supabase, kiểm tra toàn bộ | Chưa bắt đầu | | |
