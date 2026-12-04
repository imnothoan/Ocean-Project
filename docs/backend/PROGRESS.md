# Tiến trình backend

Bản hợp nhất ngày 04/12/2026 dùng Express nói chuyện với Supabase của lớp khi mở app bằng `npm run phone`. Các bước chuyển sang PostgreSQL độc lập dưới đây ghi lại quá trình phát triển nhánh PR. [Cấu hình đang dùng](../../backend/README.md)

Mỗi chặng ghi: ngày, việc đã làm, cách kiểm tra, commit. Để hoàn tác một chặng: `git revert <commit>`.

| Chặng | Trạng thái | Commit | Ghi chú |
|---|---|---|---|
| 0. Plan | Xong 04/12 | 6487921 | Đã duyệt, lựa chọn ở [PLAN.md](PLAN.md) mục 3 |
| 1. Tách thư mục | Xong 04/12 | xem `git log` ("Split the app into frontend and backend folders") | FE vào `frontend/`; `supabase/` và `tests/sql` vào `backend/`. CI chạy trong `frontend/`. Kiểm tra: `npm run typecheck` OK, `npm test` 49/49, `expo export --platform android` OK |
| 2. Khung server + Docker Postgres | Xong 04/12 | xem `git log` ("Start the Express API") | Express 5 + TypeScript (chạy bằng tsx), `pg`, zod, helmet, cors. Docker Compose project `ocean-project`, Postgres 16 cổng 5433, DB `ocean` và `ocean_test`. Hàm `asUser()` đặt `request.jwt.claim.sub` + role trong transaction để RLS hoạt động. Kiểm tra: `tsc` OK, `npm test` 2/2 (`/api/health` 200, 404 JSON) |
| 3. Database (migration + seed) | Xong 04/12 | xem `git log` ("Build the database") | `db/migrations/0000_platform.sql` thay phần Supabase từng lo: role `anon`/`authenticated`/`service_role`, `auth.users`, `auth.uid()`/`auth.jwt()`, bảng refresh token và mã quên mật khẩu, `storage.buckets/objects`. 38 migration cũ chạy nguyên văn. `npm run db:migrate` / `db:reset`. Seed `db/seed/0001_demo.sql`: 4 tài khoản (mật khẩu `Ocean@123`, `admin@ocean.local` là admin), 4 sự kiện, recap, 3 bài đăng, 2 báo cáo, 29 ngày số cân. Kiểm tra: 15/15 script `tests/sql` qua, test RLS (khách, chủ, người khác) qua, tổng 20/20 |
| 4. Auth | Xong 04/12 | xem `git log` ("Sign members in through the API") | API `/api/auth`: `signup`, `login`, `refresh` (xoay vòng refresh token, lưu băm), `logout`, `me`, `recover` (mã 6 số in ra console server), `recover/verify`, `password`. JWT 1 giờ, bcrypt. FE: `frontend/src/lib/api.ts` (client fetch, lưu phiên AsyncStorage, tự refresh, tự tìm IP máy chạy server qua Expo) thay `supabase.auth` trong `DesignApp`, `AuthScreen`, `authService`, `account`. Kiểm tra: backend 26/26 test, FE typecheck OK + 48/48 test, đăng nhập `demo@ocean.local` trên web preview thành công. **Lưu ý tạm thời**: các màn dữ liệu chưa chuyển vẫn gọi Supabase hosted với quyền khách nên báo lỗi quyền cho tới khi chặng 5-10 xong |
| 5. Upload ảnh | Xong 04/12 | xem `git log` ("Keep uploaded photos on the API server") | `/api/storage/:bucket/object` (POST byte ảnh, DELETE), `/list`, `/sign`; `/files/:bucket/<đường dẫn>` phục vụ file (bucket công khai mở, riêng tư cần link ký 1 lần có hạn). File lưu ở `backend/uploads/`, quyền ghi/xóa/đọc vẫn do RLS trên `storage.objects`. Giới hạn 10 MB, chỉ JPEG/PNG/WebP, chặn `..`. FE: `frontend/src/lib/storage.ts` cùng cách gọi `from(bucket).upload/remove/list/createSignedUrl/getPublicUrl`, thay ở 11 file. Kiểm tra: backend 32/32 (gồm ghi vào thư mục người khác bị 403, link ký chỉ cho chủ), FE typecheck + 48/48 |
| 6. Báo cáo + thông báo + bản đồ | Xong 04/12 | xem `git log` ("Serve reports, notifications and the public map") | `/api/reports` (GET kèm ảnh/lịch sử/follow-up, POST, PATCH khi còn `submitted`, DELETE, `/:id/history`, `/:id/evidence`, `/:id/followups`, `/:id/review` cho admin, `/:id/map-pin`), `/api/notifications` (GET, `/:id/read`), `/api/map/observations`, `/api/map/pins`. Helper `forRequest`/`rpc` trong `src/db/request.ts`. FE: hàm trong `lib/supabase.ts`, `reports.ts`, `ReportDecisionSheet`, `Q31Screen`, bản đồ trong `useProjectData`. Kiểm tra: backend 37/37 (người khác không thấy/sửa, admin duyệt, báo cũ bị từ chối, thông báo, lịch sử 3 bước), FE typecheck + 48/48, web preview gọi `/api/map/*`, `/api/reports`, `/api/notifications` đều 200 |
| 7. Sự kiện | Xong 04/12 | xem `git log` ("Run events through the API") | `/api/events` (GET `?scope=all`, POST, PATCH chỉ người tổ chức), `/registrations` (GET, PATCH duyệt), `/:id/registrations` (đăng ký lại trả bản cũ), `/:id/participants`, `/checkins`, `/:id/checkin`, `/:id/checkin-code`, `/:id/feedback`, `/:id/messages` (phân trang theo con trỏ), `/recaps`, `/:id/recaps`, `/:id/team`, `/:id/packing/:item`; `/api/profiles?ids=`. Helper `insertSql`/`updateSql` chỉ nhận cột đã khai báo. FE: hàm sự kiện trong `lib/supabase.ts`, `events.ts`, `EventChecklistScreen`, `useEventConversation`, `EventParticipantsScreen`, `EventDetailScreen`, `useProjectData`. Kiểm tra: backend 43/43 (chỉ chủ sửa, đăng ký 2 lần, mã check-in, người ngoài không chat, recap chỉ chủ), FE typecheck + 48/48, tab Sự kiện trên web hiện sự kiện seed |
| 8. Cộng đồng + hồ sơ | Xong 04/12 | xem `git log` ("Build the community feed and profiles in the API") | `/api/community/feed` (server ghép bài thành viên + field note của nhóm, kèm tác giả, số like, đã like, bình luận), `/posts` (GET, POST), `/posts/mine/count`, `/supported?since=`, `/:kind/:id/like` (PUT/DELETE, kind = posts/notes), `/:kind/:id/comments`, `/directory`, `/follows/:userId`, `/groups/:id/membership`; `/api/profiles/me` (GET, PUT, trùng handle → 409), `/api/profiles/me/ranking`. FE: `data.ts` bỏ 4 truy vấn ghép phía client, `CommunityContext`, `CommunityContent`, `media.ts`, `account.tsx`, bảng xếp hạng (phần hồ sơ), `useProjectData`. Kiểm tra: backend 48/48, FE typecheck + 48/48, tab Cộng đồng trên web hiện feed |
| 9. Học tập + gamification | Xong 04/12 | xem `git log` ("Move learning, points and volunteering to the API") | `/api/learning/guides?kind=`, `/saved/:frameId`, `/progress`, `/green-guide/complete`, `/sorting-quiz`; `/api/gamification/points`, `/xp`, `/badges?zone=`, `/leaderboard?period=`, `/claims`, `/rewards/redeem`; `/api/volunteers/applications` (GET, POST, PATCH admin), `/training`. Luật (cộng điểm 1 lần, 300 điểm mới đổi quà, đủ 18 tuổi + 3 báo cáo đã xử lý mới được đăng ký tình nguyện) vẫn nằm trong hàm SQL và RLS. FE: `useGuides`, `Learning`, `volunteer`, `VolunteerLists`, `interactions`, bảng xếp hạng, `useProjectData`. Kiểm tra: backend 53/53, FE typecheck + 48/48 |
| 10. Gây quỹ + tác động | Xong 04/12 | xem `git log` ("Record pledges and measured impact through the API") | `/api/donations/campaigns`, `/campaigns/:id/updates?kind=`, `/pledges` (GET, POST, gửi lại cùng id không ghi 2 lần, chỉ chiến dịch đã công bố); `/api/impact/waste-by-day`. Cột `date` trả nguyên chuỗi `YYYY-MM-DD`. FE: `createDonation`, `loadImpactMetrics`, `Fundraising`, `useProjectData`. Kiểm tra: backend 56/56, FE typecheck + 48/48 |
| 11. Gỡ Supabase, kiểm tra toàn bộ | Xong 04/12 | xem `git log` ("Remove Supabase and document running the full stack") | Gỡ `@supabase/supabase-js`; `lib/supabase.ts` đổi thành `lib/services.ts` (chỉ còn hàm gọi API); bỏ `orderedRows`; chữ "Supabase" trên giao diện đổi thành "máy chủ"; `.env.example` chỉ còn `EXPO_PUBLIC_API_URL`. Tài liệu: [API.md](API.md), README gốc (chạy server + app, tài khoản mẫu, tường lửa cổng 4000), `backend/README.md`. Kiểm tra: không còn import supabase trong `frontend/src`, backend typecheck + 56/56, FE typecheck + 46/46, web preview: đăng ký tài khoản mới, hồ sơ tải được, mọi request tới `:4000` trả 200. **Còn lại**: test Python `frontend/tests/ios` vẫn viết cho Supabase |

## Kiểm tra tay toàn bộ luồng (04/12)

Chạy trên web preview với server thật, tài khoản mới đăng ký và `admin@ocean.local`:

- Báo cáo ô nhiễm kèm ảnh, vị trí, chia sẻ ghim gần đúng → admin nhận → xử lý xong. Người báo nhận 2 thông báo, lịch sử 3 bước, bản đồ công khai hiện ghim làm tròn.
- Sự kiện: đăng ký → người tổ chức duyệt → chat 2 chiều → check-in bằng mã. Điểm, chuỗi ngày, huy hiệu First Cleanup cập nhật.
- Cộng đồng: đăng bài kèm ảnh, like, bình luận field note.
- Học tập: quiz phân loại (+10 XP). Đổi quà: dưới 300 điểm bị chặn với thông báo đúng, đủ 300 điểm nhận mã và số dư về 0.
- Gây quỹ: cam kết $10, xem lại trong lịch sử cam kết. Đăng ký tình nguyện viên khi đủ điều kiện.
- Quên mật khẩu: mã 6 số trong console server → đặt mật khẩu mới → đăng nhập được.

Lỗi tìm thấy và đã sửa:
- Chat nhóm hiện mỗi tin 2 lần: con trỏ "tin mới hơn" gửi thời gian dạng mili giây còn Postgres lưu micro giây, nên tin cuối bị trả lại. Server so sánh theo mili giây; thêm test.
- Sự kiện mẫu rơi vào giờ lẻ theo lúc chạy seed (ví dụ "Morning Cleanup" lúc 15:00). Seed đặt theo giờ Việt Nam: 06:00, 08:00, 14:00.
- Màn quên mật khẩu còn nói "email"/"liên kết" dù chỉ dùng mã 6 số; đổi chữ thành "mã khôi phục".

Sau khi thử, database được `db:reset` về dữ liệu mẫu.

## Kiểm tra trên emulator Android (04/12)

Expo Go SDK 58 trên emulator API 35, app gọi server qua `adb reverse tcp:4000 tcp:4000`, tài khoản mới đăng ký trên máy:

- Báo cáo ô nhiễm kèm ảnh từ thư viện, bổ sung cập nhật; admin duyệt qua API → app hiện lịch sử 3 bước và 2 thông báo khi mở lại app.
- Sự kiện: đăng ký → người tổ chức duyệt → chat 2 chiều (không lặp tin) → check-in bằng mã. Điểm, chuỗi ngày, huy hiệu cập nhật.
- Cộng đồng: like, bình luận, đăng bài kèm ảnh; sửa hồ sơ và ảnh đại diện.
- Cam kết ủng hộ $5; lưu bài học; quiz (+10 XP); đổi quà (thiếu điểm bị chặn, đủ điểm nhận mã); đăng ký tình nguyện viên.
- Đăng xuất, sai mật khẩu báo đúng, quên mật khẩu bằng mã 6 số → đăng nhập bằng mật khẩu mới.

Lỗi tìm thấy và đã sửa:
- Vừa đăng nhập xong app vẫn coi là khách ("You must be signed in") vì phiên đọc lần đầu bị giữ lại; thêm test `apiSession.test.ts`.
- Thông báo mã quà luôn hiện tiếng Việt; ô bình luận và hồ sơ ghi "Guest" cho thành viên chưa đặt tên.

Chưa kiểm được: bản đồ Google trên emulator chỉ hiện nền trống (không lỗi trong log, component bản đồ không đổi khi chuyển server). Cần xem trên điện thoại thật.

Kiểm tra cuối: backend typecheck + 56/56, FE typecheck + 47/47. Database `db:reset` về dữ liệu mẫu.
