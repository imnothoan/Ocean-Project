-- Demo accounts and activity so the app has something to show on a fresh database.
-- Password for every demo account: Ocean@123
-- Dates are relative to the day the seed runs.

insert into auth.users (id, email, encrypted_password, raw_app_meta_data) values
  ('00000000-0000-4000-8000-000000000001', 'admin@ocean.local',  crypt('Ocean@123', gen_salt('bf', 10)), '{"role":"admin"}'),
  ('00000000-0000-4000-8000-000000000002', 'demo@ocean.local',   crypt('Ocean@123', gen_salt('bf', 10)), '{"role":"ctv"}'),
  ('00000000-0000-4000-8000-000000000003', 'linh@ocean.local',   crypt('Ocean@123', gen_salt('bf', 10)), '{}'),
  ('00000000-0000-4000-8000-000000000004', 'minh@ocean.local',   crypt('Ocean@123', gen_salt('bf', 10)), '{}')
on conflict do nothing;

insert into public.ocean_profiles (id, display_name, handle, location, bio, interests, public_ranking) values
  ('00000000-0000-4000-8000-000000000001', 'Ocean Admin', 'ocean_admin', 'Đà Nẵng', 'Duyệt báo cáo và quản lý sự kiện.', '{}', false),
  ('00000000-0000-4000-8000-000000000002', 'Demo Member', 'demo_member', 'Đà Nẵng', 'Thích dọn biển cuối tuần.', '{"Beach cleanup","Wildlife"}', true),
  ('00000000-0000-4000-8000-000000000003', 'Linh Trần', 'linh_tran', 'Sơn Trà', 'Theo dõi rùa biển.', '{"Wildlife"}', true),
  ('00000000-0000-4000-8000-000000000004', 'Minh Lê', 'minh_le', 'Ngũ Hành Sơn', 'Zero waste mỗi ngày.', '{"Zero waste"}', true)
on conflict do nothing;

insert into public.events (id, owner_id, title, description, event_date, location, capacity, category, difficulty,
  duration_minutes, latitude, longitude, preparation, safety, is_example) values
  ('00000000-0000-4000-8100-000000000001', '00000000-0000-4000-8000-000000000001', 'Mỹ Khê Morning Cleanup',
   'Cùng nhặt rác nhựa dọc bãi biển Mỹ Khê trước giờ đông khách.', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') + interval '3 days 6 hours',
   'Bãi biển Mỹ Khê, Đà Nẵng', 40, 'Cleanup', 'Easy', 120, 16.0617, 108.2471, '{"Găng tay","Mũ","Bình nước"}',
   'Không nhặt vật sắc nhọn bằng tay không.', false),
  ('00000000-0000-4000-8100-000000000002', '00000000-0000-4000-8000-000000000001', 'Sơn Trà Reef Watch',
   'Ghi nhận san hô và rác thải ở rạn Sơn Trà cùng nhóm lặn.', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') + interval '8 days 8 hours',
   'Bán đảo Sơn Trà, Đà Nẵng', 15, 'Wildlife', 'Moderate', 180, 16.1180, 108.2770, '{"Kính lặn","Kem chống nắng"}',
   'Luôn đi theo cặp khi xuống nước.', false),
  ('00000000-0000-4000-8100-000000000003', '00000000-0000-4000-8000-000000000003', 'Zero Waste Workshop',
   'Học cách phân loại rác và làm đồ tái chế tại nhà.', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') + interval '12 days 14 hours',
   'Nhà văn hóa Ngũ Hành Sơn', 30, 'Workshop', 'Easy', 90, 16.0006, 108.2635, '{"Chai nhựa sạch"}', '', false),
  ('00000000-0000-4000-8100-000000000004', '00000000-0000-4000-8000-000000000001', 'Thọ Quang Harbour Sweep',
   'Buổi dọn cảng cá đã diễn ra.', (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh') - interval '10 days' + interval '6 hours 30 minutes',
   'Cảng cá Thọ Quang, Đà Nẵng', 50, 'Cleanup', 'Moderate', 150, 16.0950, 108.2420, '{}', '', false)
on conflict do nothing;

update public.events set ended_at = event_date + interval '150 minutes' where id = '00000000-0000-4000-8100-000000000004';

insert into public.event_registrations (event_id, owner_id, participant_name, participant_email, status) values
  ('00000000-0000-4000-8100-000000000001', '00000000-0000-4000-8000-000000000003', 'Linh Trần', 'linh@ocean.local', 'approved'),
  ('00000000-0000-4000-8100-000000000001', '00000000-0000-4000-8000-000000000004', 'Minh Lê', 'minh@ocean.local', 'pending'),
  ('00000000-0000-4000-8100-000000000004', '00000000-0000-4000-8000-000000000002', 'Demo Member', 'demo@ocean.local', 'approved')
on conflict do nothing;

insert into public.event_recaps (event_id, author_id, body, total_kg, recyclable_kg, participant_count, restored_area_m2) values
  ('00000000-0000-4000-8100-000000000004', '00000000-0000-4000-8000-000000000001',
   '42 tình nguyện viên đã gom 86 kg rác quanh cảng, phần lớn là lưới và chai nhựa.', 86, 51, 42, 1200);

insert into public.impact_metrics (metric_date, total_kg, plastic_kg, organic_kg, other_kg, is_example)
select d::date, round((40 + 25 * sin(n))::numeric, 1), round((22 + 12 * sin(n))::numeric, 1), round((10 + 5 * cos(n))::numeric, 1), 8, false
from generate_series(current_date - 29, current_date - 1, interval '1 day') with ordinality as g(d, n)
on conflict do nothing;

insert into public.community_posts (author_id, body, topic, location, created_at) values
  ('00000000-0000-4000-8000-000000000003', 'Sáng nay thấy một bé rùa xanh ở Sơn Trà, mọi người nhớ giữ khoảng cách nhé!', 'Wildlife', 'Sơn Trà', now() - interval '3 hours'),
  ('00000000-0000-4000-8000-000000000004', 'Mẹo nhỏ: mang hộp cơm riêng khi mua đồ ăn sáng, một tuần bớt được cả chục hộp xốp.', 'Zero waste', 'Ngũ Hành Sơn', now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000000002', 'Ai đi Mỹ Khê cuối tuần này không? Mình cần thêm 3 bạn cầm bao.', 'Beach cleanup', 'Mỹ Khê', now() - interval '2 days');

insert into public.reports (owner_id, category, title, location, status, details, created_at) values
  ('00000000-0000-4000-8000-000000000002', 'pollution', 'Rác nhựa dồn sau mưa', 'Bãi biển Mỹ Khê', 'reviewing',
   '{"severity":"Moderate","wasteType":"Plastic"}', now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000000002', 'animal', 'Sứa trôi dạt vào bờ', 'Bãi biển Phạm Văn Đồng', 'submitted',
   '{"species":"Jellyfish"}', now() - interval '5 hours');
