-- Bilingual editions of the classroom project's published material.
-- New records can keep their original language until their publisher adds an edition.
alter table public.community_groups add column description_vi text;
alter table public.community_field_notes add column title_vi text, add column body_vi text;
alter table public.field_note_comments add column body_vi text check (body_vi is null or author_id is null);
alter table public.fundraising_campaigns add column name_vi text, add column description_vi text;
alter table public.campaign_updates add column title_vi text, add column body_vi text;

update public.community_groups g set description_vi = t.translation
from (values
  ('da-nang-green-crew', 'Weekly beach and street cleanups.', 'Cùng dọn rác ở bãi biển và trên các tuyến phố mỗi tuần.'),
  ('ocean-guardians', 'Protect marine life and habitats.', 'Bảo vệ sinh vật biển và môi trường sống của chúng.'),
  ('zero-waste-campus', 'Make sustainable habits easier.', 'Cùng xây dựng thói quen sống bền vững trong trường.'),
  ('local-biodiversity-club', 'Discover and protect local biodiversity.', 'Tìm hiểu và bảo vệ đa dạng sinh học tại địa phương.'),
  ('shoreline-notebook', 'Identify common beach litter and compare ways to keep it out of waterways.', 'Nhận biết các loại rác thường gặp trên bãi biển và trao đổi cách ngăn rác trôi ra sông, biển.'),
  ('turtle-watch-circle', 'Practice observing sea turtles without disturbing them.', 'Tập quan sát rùa biển từ xa, giữ yên tĩnh và để rùa tự di chuyển.'),
  ('refill-workshop', 'Compare reusable containers and local recycling guidance.', 'Trao đổi về đồ đựng dùng nhiều lần và hướng dẫn phân loại rác ở từng địa phương.')
) t(id, original, translation) where g.id = t.id and g.description = t.original;

update public.community_field_notes n set title_vi = t.title_vi, body_vi = t.body_vi
from (values
  ('shoreline-notebook', 'What counts as marine debris?',
   'Những gì được xem là rác biển?',
   'Nắp chai, một đoạn dây câu hay tấm lưới bị thất lạc đều có thể trở thành rác biển. Những mảnh nhỏ cũng cần được ghi nhận. Khi khảo sát bờ biển, hãy ghi rõ bạn đã thấy vật gì và tìm thấy ở đâu.'),
  ('turtle-watch-circle', 'Watch sea turtles from a distance',
   'Quan sát rùa biển từ xa',
   'Khi rùa nổi lên, hãy chừa khoảng trống để rùa thở. Giữ khoảng cách, dùng chế độ thu phóng của máy ảnh và để trống đường rùa bơi ra biển. Bạn có thể ghi chép những gì quan sát được. Hãy tránh chạm vào rùa, đuổi theo hoặc cho rùa ăn.'),
  ('refill-workshop', 'Can this bottle go in the recycling bin?',
   'Chai này có bỏ vào thùng tái chế được không?',
   'Hãy xem hướng dẫn của đơn vị thu gom ở nơi bạn sống. Con số trên nhựa cho biết loại vật liệu. Mỗi đơn vị thu gom sẽ quy định loại vật liệu và dạng bao bì mà họ tiếp nhận. Đổ hết phần còn lại trong chai trước khi đem đi thu gom.')
) t(group_id, original, title_vi, body_vi) where n.group_id = t.group_id and n.title = t.original;

update public.field_note_comments c set body_vi = t.translation
from public.community_field_notes n, (values
  ('shoreline-notebook', 'Field note: A count of items and a weight describe different things. Include the unit when sharing your own survey.',
   'Ghi chép thực địa: Số món rác và khối lượng rác là hai số đo khác nhau. Khi chia sẻ kết quả khảo sát, hãy ghi rõ đơn vị của từng số đo.'),
  ('turtle-watch-circle', 'Field note: If the animal changes its behaviour as you approach, back away. Follow the local viewing rules at the beach.',
   'Ghi chép thực địa: Nếu rùa đổi hành vi khi bạn tiến lại gần, hãy lùi ra. Tuân thủ quy định quan sát động vật tại bãi biển.'),
  ('refill-workshop', 'Discussion prompt: Does your campus collect caps with bottles or separately? A link to the local collector’s instructions can help other members.',
   'Cùng trao đổi: Ở trường bạn, nắp chai được thu gom cùng chai hay để riêng? Bạn có thể chia sẻ liên kết đến hướng dẫn của đơn vị thu gom để mọi người cùng tham khảo.')
) t(group_id, original, translation)
where c.post_id = n.id and n.group_id = t.group_id and c.author_id is null and c.body = t.original;

update public.fundraising_campaigns set
  name_vi = 'Cam kết dọn rác ven biển',
  description_vi = 'Ghi lại ý định ủng hộ các buổi dọn rác ven biển. Trong bài tập Ocean Project, cam kết nằm trong lịch sử riêng của bạn. Bạn có thể chia sẻ giấy ghi nhận nếu muốn.'
where name = 'Coastal cleanup pledge board' and organizer = 'Ocean Project · UX/UI class';

update public.campaign_updates u set
  title_vi = 'Đã mở bảng cam kết',
  body_vi = 'Bạn có thể chọn số tiền bằng USD và lưu cam kết cá nhân. Giấy ghi nhận có tên chiến dịch, ngày và mã tham chiếu. Đây là nơi ghi nhận ý định ủng hộ.'
from public.fundraising_campaigns c
where u.campaign_id = c.id and c.name = 'Coastal cleanup pledge board'
  and c.organizer = 'Ocean Project · UX/UI class' and u.title = 'Pledge board opened' and u.kind = 'update';
