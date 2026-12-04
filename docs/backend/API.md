# API Ocean Project

Gốc: `http://<máy chạy server>:4000`. Mọi route trả JSON. Lỗi có dạng `{ "error": { "message", "code" } }`.

Đăng nhập: gửi `Authorization: Bearer <access_token>`. Không có token thì request chạy với quyền khách (`anon`). Quyền đọc/ghi từng dòng do Row Level Security trong PostgreSQL quyết định, nên cùng một route trả dữ liệu khác nhau theo người gọi.

Mã lỗi thường gặp: 400 dữ liệu sai hoặc vi phạm luật nghiệp vụ, 401 chưa đăng nhập / token hết hạn (`session_expired`), 403 không có quyền, 404 không thấy, 409 trùng.

## Auth `/api/auth`

| Method | Đường dẫn | Việc |
|---|---|---|
| POST | `/signup` | `{email, password}` → `{session}` (cấp phiên ngay) |
| POST | `/login` | `{email, password}` → `{session}` |
| POST | `/refresh` | `{refresh_token}` → phiên mới (refresh token cũ bị thu hồi) |
| POST | `/logout` | `{refresh_token}` |
| GET | `/me` | người dùng hiện tại |
| POST | `/recover` | `{email}`; Supabase gửi thư khôi phục về địa chỉ tài khoản |
| POST | `/recover/verify` | `{email, token}` hoặc `{token_hash}` trong thư → `recovery_token` |
| POST | `/password` | `{password}` với `Authorization: Bearer <recovery_token>` |

`session` = `{access_token (1 giờ), refresh_token, expires_at, user}`.

## File `/api/storage`, `/files`

Bucket: `report-evidence` (riêng tư), `profile-photos`, `community-photos`, `event-photos`.

| Method | Đường dẫn | Việc |
|---|---|---|
| POST | `/api/storage/:bucket/object?path=` | body là byte ảnh (JPEG/PNG/WebP, tối đa 10 MB) |
| DELETE | `/api/storage/:bucket/object` | `{paths: []}` |
| GET | `/api/storage/:bucket/list?prefix=&search=` | liệt kê |
| POST | `/api/storage/:bucket/sign` | `{path, expiresIn}` → link ký cho bucket riêng tư |
| GET | `/files/:bucket/<path>` | tải file (bucket riêng tư cần `?token=`) |

## Nghiệp vụ

| Nhóm | Route chính |
|---|---|
| Báo cáo | `GET/POST /api/reports`, `PATCH/DELETE /api/reports/:id`, `/:id/history`, `/:id/evidence`, `/:id/followups`, `POST /:id/review` (admin), `/:id/map-pin` |
| Thông báo | `GET /api/notifications`, `POST /api/notifications/:id/read` |
| Bản đồ | `GET /api/map/observations`, `GET /api/map/pins` |
| Sự kiện | `GET/POST /api/events`, `PATCH /api/events/:id`, `/registrations`, `/:id/registrations`, `/:id/participants`, `/checkins`, `/:id/checkin`, `/:id/checkin-code`, `/:id/feedback`, `/:id/messages`, `/recaps`, `/:id/recaps`, `/:id/team`, `/:id/packing/:item` |
| Hồ sơ | `GET /api/profiles?ids=`, `GET/PUT /api/profiles/me`, `PUT /api/profiles/me/ranking` |
| Cộng đồng | `GET /api/community/feed`, `GET/POST /posts`, `/posts/mine/count`, `/supported?since=`, `PUT/DELETE /:kind/:id/like`, `/:kind/:id/comments` (kind = `posts` hoặc `notes`), `/directory`, `/follows/:userId`, `/groups/:id/membership` |
| Học tập | `/api/learning/guides?kind=`, `/saved/:frameId`, `/progress`, `/green-guide/complete`, `/sorting-quiz` |
| Điểm, XP | `/api/gamification/points`, `/xp`, `/badges?zone=`, `/leaderboard?period=`, `/claims`, `/rewards/redeem` |
| Tình nguyện | `/api/volunteers/applications` (PATCH cho admin), `/training` |
| Gây quỹ | `/api/donations/campaigns`, `/campaigns/:id/updates?kind=`, `GET/POST /pledges` |
| Tác động | `/api/impact/waste-by-day` |
| Khác | `GET /api/health` |

`GET /api/community/feed?author=<uuid>` lấy 30 bài công khai mới nhất của chính tác giả. `GET /api/community/feed?post=<uuid>` lấy bài viết hoặc ghi chép được chọn cùng bình luận và trạng thái thích của người đang xem. Cả hai truy vấn áp dụng quyền đọc của phiên hiện tại.

Trang hồ sơ đọc `GET /api/community/members/:id/activity`. Trang đầu trả 12 bài gần nhất, tổng số bài và điểm nếu người xem có quyền đọc thứ hạng đã công khai. Khi `hasMore` còn đúng, truyền `before` và `afterId` của bài cuối để đọc tiếp.

Code từng nhóm: `backend/src/modules/<nhóm>/*.routes.ts`. Test minh họa cách gọi: `backend/tests/*.test.ts`.
