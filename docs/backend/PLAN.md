# Kế hoạch backend Node.js Express + SQL cho Ocean Project

> Trạng thái: **ĐÃ DUYỆT 04/12/2026**. Các lựa chọn đã chốt ở mục 3.
> Tiến trình từng chặng: [PROGRESS.md](PROGRESS.md)

## 1. Hiện trạng frontend (đã đọc ngày 04/12/2026)

- App Expo SDK 58 / React Native 0.88 / TypeScript, chạy trên iOS, Android và web. Điểm vào `App.tsx` → `src/features/design/DesignApp.tsx`.
- FE **đang gắn trực tiếp vào Supabase** (project `eennwumflulpfhcfzupe`) qua `@supabase/supabase-js`. Không có backend riêng.
- Khoảng **105 lời gọi** `.from()` / `.rpc()` rải trong **~50 file** (`src/lib/supabase.ts`, `useProjectData.ts`, `DesignApp.tsx`, `CommunityContent.tsx`, `account.tsx`, `Learning.tsx`, `events.ts`, `media.ts`...). Không dùng realtime.
- Supabase đang đảm nhận 4 vai trò, backend mới phải thay cả 4:

| Vai trò | Hiện tại | Quy mô |
|---|---|---|
| Database | PostgreSQL, `bootstrap.sql` + 37 migration | 33 bảng `public`, 4 bảng `private`, 1 view `measured_waste_by_day` |
| Logic trong DB | Hàm plpgsql + trigger | 18 hàm RPC (`review_report`, `check_in_to_event`, `ocean_leaderboard`, `my_xp_activity`...), 12 trigger |
| Phân quyền | Row Level Security dựa trên `auth.uid()` | 91 policy |
| Auth | Supabase Auth: đăng ký, đăng nhập email/mật khẩu, gửi lại email xác nhận, quên mật khẩu, tự làm mới phiên | 1 màn `AuthScreen` + `authService.ts` + `recovery.ts` |
| Lưu file | Supabase Storage | 4 bucket: `report-evidence` (riêng tư), `community-photos`, `event-photos`, `profile-photos`; dùng `upload`, `remove`, `getPublicUrl`, `createSignedUrl` |

- Nhóm nghiệp vụ: Báo cáo ô nhiễm/sinh vật (+ ảnh, theo dõi trạng thái, duyệt, ghim bản đồ công khai), Sự kiện (đăng ký, duyệt người tham gia, check-in mã, chat nhóm, recap, feedback, checklist đồ mang theo), Cộng đồng (bài đăng, like, bình luận, nhóm, theo dõi, field notes, hồ sơ), Học tập & gamification (hướng dẫn, quiz, XP, nhiệm vụ ngày, bảng xếp hạng, huy hiệu, đổi thưởng, tình nguyện viên & đào tạo), Gây quỹ (chiến dịch, cam kết ủng hộ, cập nhật), Tác động (số cân, quan trắc ven biển), Thông báo.
- Đã có sẵn 15 kịch bản kiểm thử SQL trong `tests/sql/` và test vitest trong `tests/`, có thể tái dùng để kiểm tra backend.

## 2. Hướng tiếp cận đề xuất

Thay Supabase bằng một API Express do mình làm chủ, **giữ nguyên giao diện và hành vi** của FE.

1. **Database**: PostgreSQL 16 chạy bằng Docker Compose. Lý do: toàn bộ schema đang là Postgres (uuid, jsonb, timestamptz, plpgsql, view), nên chuyển gần như 1-1. Chuyển sang MySQL/SQLite sẽ phải viết lại cả 18 hàm và 12 trigger.
2. **Phân quyền**: giữ các hàm SQL và RLS. Mỗi request đã đăng nhập chạy trong một transaction có `set_config('app.user_id', ...)`; tạo schema `auth` giả lập với `auth.uid()` đọc giá trị này. Cách này tái dùng được 91 policy và 18 hàm đã kiểm thử, giảm rủi ro sai quyền. Express vẫn kiểm tra đầu vào và quyền ở tầng service cho các thao tác quan trọng.
3. **Truy cập dữ liệu**: `pg` + SQL thuần. Migration SQL cũ được chuyển vào `backend/db/migrations` (bỏ phần riêng của Supabase như `storage.buckets`, `grant ... to anon/authenticated`).
4. **Auth**: tự làm bằng JWT. Access token ngắn hạn (15 phút) + refresh token xoay vòng, lưu dạng băm trong bảng `auth.refresh_tokens`. Mật khẩu băm bằng bcrypt. Xác nhận email và quên mật khẩu gửi bằng Nodemailer; ở môi trường dev, đường link/mã in ra console.
5. **Lưu file**: lưu trên đĩa `backend/uploads/<bucket>/...` qua Multer, giới hạn 10 MB và loại ảnh jpeg/png/webp như bucket hiện tại. Bucket công khai phục vụ tĩnh; `report-evidence` và `profile-photos` riêng tư dùng URL ký có hạn. Viết qua một interface `StorageDriver` để sau này đổi sang S3/MinIO.
6. **FE**: thay `supabase-js` bằng `src/lib/api.ts` (fetch + tự làm mới token, lưu phiên bằng AsyncStorage). Chuyển từng nhóm nghiệp vụ theo chặng, giữ nguyên dạng trả về `{ data, error }` mà các màn đang dùng để hạn chế sửa UI. Biến `EXPO_PUBLIC_API_URL` trỏ tới server (điện thoại dùng IP LAN của máy).
7. **Kiểm thử**: Vitest + Supertest cho API, chạy với Postgres thật trong Docker; tái dùng `tests/sql/*`. Mỗi chặng chạy `npm run typecheck`, `npm test` của FE và test server trước khi commit.

### Cấu trúc thư mục đề xuất

```
backend/
  package.json, tsconfig.json, .env.example
  docker-compose.yml           # postgres:16
  db/
    migrations/                # SQL chuyển từ supabase/ (đánh số lại)
    seed/                      # dữ liệu công khai: guides, quan trắc, chiến dịch...
  src/
    app.ts, server.ts
    config/                    # đọc env, kiểm tra bằng zod
    db/                        # pool, drizzle, withUser(userId, tx => ...)
    middleware/                # auth, validate (zod), error handler, rate limit
    storage/                   # StorageDriver + LocalDiskDriver
    modules/
      auth/  reports/  events/  community/  learning/
      gamification/  donations/  impact/  notifications/  profiles/  uploads/
        *.routes.ts  *.controller.ts  *.service.ts  *.schema.ts
  tests/
```

## 3. Lựa chọn đã chốt (04/12/2026)

Chủ dự án ưu tiên phương án dễ làm, mục tiêu là trình diễn chức năng có backend thật cho giám khảo.

1. **SQL**: PostgreSQL 16 (Docker).
2. **Truy cập dữ liệu**: thư viện `pg` + SQL thuần, không ORM, để tái dùng SQL sẵn có. (Thay cho Drizzle ở bản nháp.)
3. **Phân quyền**: giữ RLS + hàm SQL; Express truyền user hiện tại vào từng transaction.
4. **Auth**: tự làm bằng JWT + bcrypt. Không dùng Firebase. Đăng ký xong cấp phiên ngay (như app đang làm). Mã quên mật khẩu in ra console server.
5. **Lưu file**: ổ đĩa local `backend/uploads/`.
6. **Thư mục**: `frontend/` (app Expo), `backend/` (server), còn `docs/`, `README.md`, `.github/`, `visual-evidence/` ở root. `backend/supabase/` giữ schema cũ làm nguồn chuyển đổi.
7. **Dữ liệu**: chỉ seed dữ liệu mẫu, không chuyển dữ liệu từ Supabase hosted.

## 4. Các chặng triển khai (mỗi chặng 1 commit)

| # | Chặng | Kết quả kiểm tra được |
|---|---|---|
| 0 | Plan + tài liệu (file này) | Chủ dự án duyệt |
| 1 | Tách thư mục `frontend/` và `backend/` | FE typecheck, test, bundle vẫn chạy |
| 2 | Khung server: Express + TS, config, logger, error handler, `/health`, Docker Postgres, test đầu tiên | `GET /health` trả 200, test xanh |
| 3 | Database: chuyển bootstrap + 37 migration, schema `auth` giả lập, seed dữ liệu công khai, chạy lại `tests/sql` | Migrate từ DB trống thành công, test SQL xanh |
| 4 | Auth API + FE: đăng ký, đăng nhập, refresh, đăng xuất, `/me`, xác nhận email, quên mật khẩu; thay `authService.ts`, `recovery.ts`, phiên trong `DesignApp` | Đăng ký → đăng nhập → khởi động lại app vẫn giữ phiên |
| 5 | Upload & file: 4 bucket, URL ký cho ảnh riêng tư; thay `media.ts`, `eventPhotos.ts`, ảnh đại diện | Tải ảnh lên và xem lại được |
| 6 | Báo cáo + thông báo + bản đồ: tạo/sửa/xóa báo cáo, ảnh bằng chứng, follow-up, lịch sử trạng thái, duyệt (`review_report`), ghim bản đồ, thông báo | Luồng báo cáo đầy đủ trên app |
| 7 | Sự kiện: CRUD, đăng ký & duyệt, check-in mã, chat, recap, feedback, checklist, team directory | Luồng sự kiện đầy đủ |
| 8 | Cộng đồng & hồ sơ: bài đăng, like, bình luận, nhóm, theo dõi, field notes, hồ sơ | Feed và hồ sơ hoạt động |
| 9 | Học tập & gamification: guides, lưu, quiz, XP, nhiệm vụ ngày, xếp hạng, huy hiệu, đổi thưởng, tình nguyện viên | Điểm và xếp hạng khớp |
| 10 | Gây quỹ & tác động: chiến dịch, cam kết, cập nhật, số cân, quan trắc | Màn Donate và Impact hiển thị dữ liệu thật |
| 11 | Dọn dẹp: gỡ `@supabase/supabase-js`, cập nhật README, script chạy cả hai phía, kiểm tra toàn bộ | Không còn import supabase; test & typecheck xanh |

Nếu một chặng lỗi, `git revert <commit>` của chặng đó. Không push lên remote khi chưa được đồng ý.

## 5. Rủi ro đã biết

- Một số hàm SQL dùng `auth.uid()`, `auth.jwt()` và role `authenticated`; cần schema `auth` giả lập tương thích.
- Migration có phần riêng của Supabase (`storage.objects` policy, `grant` cho role `anon`) cần bỏ hoặc chuyển sang Express.
- Điện thoại thật cần gọi server qua IP LAN; web cần bật CORS.
- Email thật cần tài khoản SMTP; nếu chưa có, dev chỉ in link ra console.
