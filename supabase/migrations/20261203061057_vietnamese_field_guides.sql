-- Vietnamese editorial copy, linked to the same sources and records as the English guides.
alter table public.field_guides
  add column title_vi text,
  add column summary_vi text,
  add column detail_vi text;

update public.field_guides g
set title_vi = v.title, summary_vi = v.summary, detail_vi = v.detail
from (values
  ('paper', 'Giấy và bìa các-tông', 'Giữ sạch và khô', 'Ép phẳng hộp giấy. Hỏi đơn vị thu gom xem họ nhận những loại giấy nào.'),
  ('pet', 'Chai nhựa', 'Chai và bao bì', 'Đổ hết chất lỏng và kiểm tra hướng dẫn thu gom tại địa phương trước khi bỏ chai vào thùng tái chế.'),
  ('glass', 'Thủy tinh', 'Chai và lọ', 'Hỏi đơn vị thu gom xem họ nhận thủy tinh màu nào. Đồ nấu ăn bằng thủy tinh và gương có thể cần được thu gom riêng.'),
  ('metal', 'Kim loại', 'Lon thực phẩm và đồ uống', 'Đổ hết phần còn lại trong lon và làm theo hướng dẫn của đơn vị thu gom tại địa phương.'),
  ('organic', 'Rác hữu cơ', 'Thức ăn thừa và cành lá', 'Tìm hiểu loại rác nào có thể ủ tại nhà hoặc gửi cho đơn vị thu gom để làm phân hữu cơ.'),
  ('batteries', 'Pin và ắc quy', 'Thu gom riêng', 'Tìm điểm thu gom phù hợp với từng loại pin. Pin sạc và pin lithium cần được xử lý riêng.'),
  ('green-turtle', 'Vích (rùa biển xanh)', 'Chelonia mydas', 'Vích sống ở vùng biển nhiệt đới và cận nhiệt đới. Tình trạng bảo tồn khác nhau giữa các quần thể.'),
  ('jellyfish', 'Sứa', 'Động vật biển không xương sống', 'Sứa dùng tế bào châm để bắt mồi. Hãy quan sát từ xa và tránh chạm vào sứa.'),
  ('blue-whale', 'Cá voi xanh', 'Balaenoptera musculus', 'Cá voi xanh thuộc nhóm cá voi tấm sừng. Thức ăn chính của chúng là loài giáp xác nhỏ gọi là krill.'),
  ('crested-tern', 'Nhàn mào lớn', 'Thalasseus bergii', 'Tra cứu tên khoa học được công nhận và phân loại của loài trong cơ sở dữ liệu GBIF.'),
  ('douc', 'Voọc chà vá chân nâu', 'Pygathrix nemaeus', 'Tra cứu tên khoa học và phân loại của loài linh trưởng này trong cơ sở dữ liệu GBIF.'),
  ('water-bottle', 'Mang theo bình nước cá nhân', 'Châm thêm khi có nước uống an toàn', 'Mang theo bình có thể rửa sạch và dùng lại.'),
  ('compost', 'Bắt đầu ủ phân hữu cơ', 'Chọn thức ăn thừa phù hợp', 'Trộn thức ăn thừa phù hợp với vật liệu khô. Kiểm tra xem hệ thống ủ của bạn tiếp nhận những vật liệu nào.'),
  ('water', 'Tiết kiệm nước', 'Chỉ dùng lượng nước cần thiết', 'Khóa vòi nước khi không sử dụng.'),
  ('bags', 'Mang theo túi dùng nhiều lần', 'Dùng lại túi mua sắm', 'Để túi ở nơi dễ lấy và mang theo trong lần mua sắm tiếp theo.'),
  ('travel', 'Mang đồ dùng nhiều lần khi đi xa', 'Chuẩn bị bình nước hoặc hộp đựng thức ăn', 'Chọn nơi châm nước phù hợp và mang theo hộp dùng nhiều lần khi đi chơi.')
) as v(slug, title, summary, detail)
where g.slug = v.slug;
