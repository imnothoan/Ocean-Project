# Kiểm thử Ocean Project trên điện thoại

## Tài khoản, hồ sơ và thành tựu · 12/12/2026

[15 ảnh và đối chiếu trước, sau](ACCOUNT_PROFILE.pdf) · [Ghi chú trên trang Sửa Design](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/Hoan---OP---GPT-Code?node-id=7826-252) · [Mã ứng dụng](https://github.com/imnothoan/Ocean-Project/commit/5fa6f34df40ad5eac8e2af2f59ceabde859dc88d)

Vòng này tập trung vào hai góp ý trong tài liệu UX/UI lần hai. [Thẻ hồ sơ mới](PROFILE_CARD.png) dùng lại nền chuyển màu, quầng sáng và mặt trời vàng của thẻ Level trên hồ sơ cũ. Mặt trời dịch sang trái để chừa chỗ cho nút sửa. Màn tài khoản dùng Afacad Flux và luồng email, mật khẩu hiện có. Dự án chưa cấu hình đăng nhập qua Google và Apple. Người dùng đổi ngôn ngữ trong Hồ sơ kể cả khi đang là khách.

| Thao tác | Kết quả trên Expo Web |
| --- | --- |
| [Tạo tài khoản](../../frontend/tests/web/account_access.py) | Ở cả hai ngôn ngữ, chuyển ô bằng bàn phím, xem hoặc ẩn mật khẩu, báo email sai ngay dưới ô nhập. Sau khi tải lại vẫn thấy tên đã lưu. Khi cố tình ngắt yêu cầu lưu tên, tài khoản vẫn dùng được và có hướng dẫn bổ sung tên. |
| [Sửa hồ sơ và đăng xuất](../../frontend/tests/web/navigation_profile.py) | Thanh tab ẩn khi sửa. Lưu và đọc lại được tên, ảnh, giới thiệu và sở thích. Hủy đăng xuất giữ bản nháp. Xác nhận đăng xuất đưa người dùng về bản đồ và lần mở trình sửa kế tiếp yêu cầu đăng nhập. Tên dài, tên người dùng 30 ký tự và tiểu sử dài đã thử ở 320, 375 và 414 điểm. |
| [Cấp độ và điểm](../../frontend/tests/web/mobile_feedback.py) | Tăng từ 90 đến 100 XP chuyển sang cấp 2 và bắt đầu ở 0/400. Làm lại cùng nhiệm vụ giữ nguyên điểm. Tại 110 XP, hồ sơ và chi tiết cấp độ cùng hiển thị 10/400. |
| [Bộ sưu tập](../../frontend/tests/web/profile_activity.py) | Lọc qua cả bốn lựa chọn, tổng bộ sưu tập vẫn tính trên 24 huy hiệu. Đã mở bảng xếp hạng, xuất dữ liệu, lịch sử điểm và điểm danh từ hồ sơ. |
| [Trang thành viên](../../frontend/tests/web/mobile_feedback.py) | Dùng tài khoản thứ hai để kiểm tra sở thích và các mốc 1, 3, 10 bài đăng. Rời bảng xếp hạng ẩn điểm, thứ hạng và huy hiệu suy ra từ điểm. Huy hiệu gắn với báo cáo riêng không hiện ở đây. |

Trang 1 của PDF dùng ảnh Expo Go trên Pixel 6 mô phỏng. Trang 2 đến 5 dùng Expo Web trong Chromium với Express và PostgreSQL riêng cho kiểm thử. Ảnh đầu trang 2 lấy từ [lần thử trước](PHONE_FEEDBACK.pdf). Ảnh cá voi do [NOAA Fisheries](https://www.fisheries.noaa.gov/species/blue-whale) cung cấp. Huy hiệu dùng hình từ Figma và [Microsoft Fluent Emoji](../../frontend/assets/badges/SOURCE.md).

- [Rà chữ](../../frontend/tests/web/phone_typography.py) đạt 109 màn mở trực tiếp × 2 kích thước × 2 ngôn ngữ. Bài này đo kích thước chữ, khung bị cắt và khả năng cuộn đến nhãn ngoài màn hình. Các màn cần dữ liệu hoặc thao tác trước đó có bài thử riêng.
- TypeScript với `--noUnusedLocals`, 57 bài kiểm thử frontend và bản xuất iOS, Android, web đều đạt. Expo Doctor đạt 20/20. Các luồng Expo Web của bản này cũng qua kiểm tra khởi động, đăng nhập lại, bộ lọc bản đồ, báo cáo có ảnh, duyệt báo cáo, đăng ký sự kiện, điểm danh, vật dụng, nhắn tin sự kiện, tình nguyện, hướng dẫn và cam kết ủng hộ.
- Chạy [bài thử hồ sơ](../../frontend/tests/web/navigation_profile.py) với `--safe-area` trong Chromium ở 414 × 896 điểm, chừa 44 điểm phía trên và 34 điểm phía dưới. Khi cuộn hết trang sửa, tâm cả hai nút cuối trang đều nhận đúng thao tác. Thanh tab ở hồ sơ cách vùng Home, còn khung chi tiết cấp độ kết thúc phía trên thanh tab.
- [Expo Go trên Pixel 6](https://github.com/imnothoan/Ocean-Project/actions/runs/48963428986) đạt tại `3bf37c1`. Đã mở hồ sơ khách, đổi sang tiếng Việt, mở đăng nhập, chuyển sang đăng ký, quay lại hồ sơ rồi thử bộ lọc sự kiện và thư viện.
- [Expo Go trên iPhone 11 mô phỏng](https://github.com/imnothoan/Ocean-Project/actions/runs/48962489368) chạy tại `29659d8`. Lượt này gồm thay đổi tài khoản, thẻ hồ sơ, đăng xuất và huy hiệu công khai. Các chỉnh sửa sau đó về bộ lọc huy hiệu, tiêu đề cấp độ dài, ảnh dự phòng và thanh trạng thái cần được phân biệt khi xem kết quả.
- Kết quả mô phỏng chưa xác nhận thời gian quét QR, bàn phím, camera hoặc GPS trên iPhone thật.

## Phản hồi sau khi dùng thử ngày 12/12/2026

[Xem 21 ảnh giao diện](PHONE_FEEDBACK.pdf) · [Bản ứng dụng đã kiểm tra](https://github.com/imnothoan/Ocean-Project/commit/ed8d2901de3c295ba5efe3365e854038b59bd436)

Trang đầu của PDF có ba ảnh Expo Go trên Pixel 6 mô phỏng ở 1080 × 2400 px. Ứng dụng đọc dữ liệu công khai của dự án Supabase qua Express. [Lượt Android tại `9d4d449`](https://github.com/imnothoan/Ocean-Project/actions/runs/48936764013) đã đạt sau khi đưa hai nút chỉ đường và chia sẻ lên trên thanh tab. [Lượt iPhone 11 mô phỏng tại `09a1931`](https://github.com/imnothoan/Ocean-Project/actions/runs/48937279450) có kết quả riêng trên GitHub Actions. Hai lượt này chạy trước bản chỉnh cuối cho phần sửa báo cáo và bổ sung minh chứng.

Sáu trang còn lại có 18 ảnh từ Expo Web trên Chromium ở 414 × 896 điểm. Nhóm dùng [bản giao diện đầu tiên](https://github.com/imnothoan/Ocean-Project/commit/3426b100b23b62afc62f3527217ef92bd0567885) và bản chỉnh báo cáo ở trên. Ảnh cá voi xanh do [NOAA Fisheries](https://www.fisheries.noaa.gov/species/blue-whale) cung cấp. [Nguồn ảnh](../../frontend/assets/community/PHOTO_CREDITS.md)

Các bài thử có ghi dữ liệu dùng tài khoản riêng, Express và PostgreSQL trong [môi trường kiểm thử tách biệt](../../frontend/tests/ios/backend/start.py). Các thao tác dưới đây đều đạt trên Chromium ở 320 × 690 và 414 × 896 điểm.

| Thao tác | Kết quả quan sát được |
| --- | --- |
| [Đổi tab và cuộn](../../frontend/tests/web/navigation_profile.py) | Logo, thanh tìm kiếm và tiêu đề ở nguyên vị trí khi cuộn. Từ Lịch, chạm lại Sự kiện mở danh sách. Tại danh sách, chạm lại để cuộn lên đầu. |
| [Lưu và mở lại hồ sơ](../../frontend/tests/web/navigation_profile.py) | Sau khi tải lại, ảnh mở được và các trường khớp với dữ liệu đã lưu. Bỏ bản sửa giữ nguyên ảnh cũ. Gỡ ảnh rồi lưu sẽ xóa ảnh khỏi thẻ cá nhân. |
| [Đọc kết quả duyệt báo cáo](../../frontend/tests/web/review_language.py) | Cả bốn bộ lọc trả đúng kết quả. Từng trạng thái có nhãn, biểu tượng và màu riêng. Người gửi đọc được lý do từ chối bằng tiếng Việt và tiếng Anh. |
| [Sửa báo cáo và bổ sung ảnh](../../frontend/tests/web/fieldwork.py) | Mở lại vẫn thấy mức độ đã lưu. Người gửi có thể bỏ bản sửa, gỡ ảnh đang chọn, gửi riêng ảnh hoặc gửi kèm ghi chú. Người duyệt xem được ảnh gốc và cả hai ảnh bổ sung. |
| [Sửa vật dụng của sự kiện đã tạo](../../frontend/tests/web/event_campaign.py) | Chủ sự kiện thêm, đổi tên và xóa vật dụng, kể cả món cuối cùng. Khi danh sách trống, các vật dụng mặc định có nhãn gợi ý. |
| [Mở chỉ đường](../../frontend/tests/web/map_events.py) | Cả hai nút chỉ đường và chia sẻ đều nằm trong vùng nhìn phía trên thanh tab. Bốn phương thức di chuyển đều chọn được trên màn hình rộng 320 điểm. |

[Bài kiểm tra chữ](../../frontend/tests/web/phone_typography.py) chạy qua 109 màn mở được bằng liên kết ở cả hai cỡ và cả hai ngôn ngữ. Cả bốn lượt đều qua. Sáu nhãn nằm ngoài vùng nhìn ban đầu trong mỗi ngôn ngữ đều đọc được khi cuộn ngang. [Bảy màn cần kết quả của một thao tác](../../frontend/tests/ios/sweep.py) và năm trạng thái logo nằm ngoài phép đo này.

TypeScript, 55 bài kiểm thử ứng dụng và 58 bài kiểm thử máy chủ đều đạt. Expo Doctor đạt 20/20. Đã xuất gói cho iOS, Android và Web. Cần thử thêm bàn phím, camera, vùng an toàn và tốc độ tải qua Wi-Fi trên điện thoại thật.

### Khi hai thành viên đồng hạng có tên dài khác nhau

Ở chiều rộng 320 điểm, một tên dài bốn dòng từng đẩy bục hạng hai lên cao hơn bục hạng nhất 32 điểm. Bản sửa dùng chiều cao của cả hàng để chừa đủ chỗ cho tên dài nhất. Hai thành viên cùng 30 XP đứng ngang nhau, người có 100 XP ở giữa và cao hơn 20 điểm. [Bài kiểm tra](../../frontend/tests/web/mobile_feedback.py) đo vị trí và đáy của cả ba bục ở chiều rộng 320, 375 và 414 điểm. Ảnh lấy từ hai lượt riêng trên Chromium với tài khoản kiểm thử.

| Trước khi sửa | Sau khi sửa |
| --- | --- |
| ![Bục bên phải cao hơn người dẫn đầu](visual-evidence/ranking-320-before.png) | ![Hai người đồng hạng đứng ngang nhau, bên dưới người dẫn đầu](visual-evidence/ranking-320-after.png) |

## Hồ sơ thành viên và bài viết công khai

Sau khi mở bài đầu tiên của một thành viên có 14 bài rồi bấm **Quay lại**, bài đó giữ nguyên vị trí trên màn hình. Trong Chromium ở 320 × 690 điểm, mép trên của dòng bài viết ở vị trí 625 điểm cả trước và sau khi quay lại. Ở 414 × 896 điểm, hai lần đo đều được 831 điểm. Nút quay lại luôn hiện khi cuộn. [Mã nguồn đã đo](https://github.com/imnothoan/Ocean-Project/commit/6c8ebf44787230326213e7fb49fbccf5ca7ab475) · [Thao tác được kiểm tra](../../frontend/tests/web/mobile_feedback.py)

Từ bảng xếp hạng, người xem mở hồ sơ của thành viên có 30 XP, 14 bài viết và một nhóm. Trang đầu hiển thị 12 bài. Bấm **Xem bài viết cũ hơn** mở được bài đầu tiên, rồi quay lại vẫn thấy bài đó. Khi tác giả rời bảng xếp hạng, người xem vẫn đọc được bài công khai, còn điểm và đường dẫn thứ hạng được ẩn. Toàn bộ lượt thử dùng tài khoản riêng trong Supabase kiểm thử. [Ảnh hồ sơ ở 414 điểm](visual-evidence/public-member-414.png) · [Bài thử qua giao diện](../../frontend/tests/web/mobile_feedback.py) · [Thiết kế hồ sơ](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/Hoan---OP---GPT-Code?node-id=666-4125)

Với tài khoản khách ở 320 điểm và 414 điểm, người xem vẫn tìm được bài cũ qua hồ sơ sau khi 30 bài của tác giả khác xuất hiện trên bảng tin. Ở giao diện tiếng Việt, truy vấn lỗi có nút **Tải lại bài viết**. Bấm nút sẽ tải lại bài ngay tại hồ sơ. Trong PostgreSQL, phép thử xóa bản ghi ở ranh giới hai trang và thêm bài mới giữa hai lần đọc vẫn trả đủ những bài còn lại, mỗi bài một lần. [Truy vấn và kiểm thử phân trang](../../backend/tests/community.test.ts) · [Bản ứng dụng đã chạy](https://github.com/imnothoan/Ocean-Project/commit/645f7ae0419f796ebc82acb60d483faa534f5f26)

## Bản Cộng đồng và Sự kiện ngày 04/12/2026

Trên bản `6c8ebf4`, với dependencies đã cài và API đã nối Supabase của lớp, lệnh `npm run phone` mất **13,86 giây** từ lúc khởi chạy đến khi hiện `iOS bundle ready` với bộ nhớ đệm mới. Lần mở tiếp theo cùng bộ nhớ đệm mất **3,22 giây**. Sáu lượt tải trên máy chạy Metro mất 0,20–0,50 giây cho gói nén 819.150 byte. Thời gian từ lúc quét QR tới khi bản đồ xuất hiện trên Wi-Fi của lớp còn cần đo bằng iPhone cầm tay. [Cách chạy và kiểm tra kết nối từ iPhone](../../README.md#chạy-bằng-expo-go-sdk-58)

Ở chiều rộng 320 điểm, người dùng tiếng Việt đọc đủ “Đang theo dõi”, chạm được cả mép nút Nhóm và mở bộ chọn ảnh từ ô soạn bài. Một tài khoản đăng ảnh từ luồng này, đọc lại bài của mình qua API và tải lại được đúng các byte đã gửi. Đã thử ba trạng thái ảnh bìa sự kiện gồm ảnh người tổ chức tải lên, sự kiện chưa có ảnh và ảnh bị lỗi khi tải. Hai trường hợp dùng ảnh thay thế đều hiện nhãn “Ảnh minh họa”. [Chi tiết hàng nút ở 320 điểm](visual-evidence/community-filters-vi-320.png) · [Bài thử qua giao diện](../../frontend/tests/web/mobile_feedback.py)

Trong database kiểm thử, tài khoản làm nhiệm vụ đi từ 90 lên 100 rồi 110 XP. Bài thử đọc lại số điểm sau khi đổi cấp, thứ hạng sau khi đổi khoảng thời gian, quyền công khai điểm và lượt thả tim sau khi tải lại bài. Ở 320 và 414 điểm, bộ rà chữ tiếng Anh và tiếng Việt đã mở 109 màn cho mỗi tổ hợp ngôn ngữ và kích thước. Sáu nhãn nằm ở phần cuộn ngang đều đọc được khi kéo đến. [Luồng XP và xếp hạng](../../frontend/tests/web/mobile_feedback.py) · [Kiểm tra chữ](../../frontend/tests/web/phone_typography.py)

Dự án Supabase của lớp hiện có 13 điểm quan trắc, 16 mục hướng dẫn, 7 nhóm và 3 bài ghi chép biên tập với 3 bình luận. Các số đếm này được đọc từ project `eennwumflulpfhcfzupe` ngày 04/12/2026. Tài khoản, bài đăng, lượt thích và ảnh dùng để kiểm thử tự động được tạo ở môi trường riêng.

Trên cùng máy chạy Expo, sau khi cài dependencies, `npm run phone` mất 21,2 giây đến dòng `iOS bundle ready` với bộ nhớ đệm Metro mới và 6,1 giây khi chạy lại. Hai lượt đều đi qua API Express của bản `2cb9ab2` và đọc được Supabase của lớp. Sáu lần tải gói iOS nén 817.179 byte qua loopback mất 0,28–0,44 giây. Thời gian quét QR rồi nhìn thấy bản đồ trên iPhone ở lớp phụ thuộc cả Wi-Fi và thiết bị.

Android Expo Go có 9 ảnh chụp, gồm bản đồ, chi tiết điểm quan trắc, chỉ đường, trang sự kiện, bộ lọc bằng hai ngôn ngữ, cài đặt ngôn ngữ, hướng dẫn tái chế và thư viện loài. [Lượt chạy Android](https://github.com/imnothoan/Ocean-Project/actions/runs/47369967573)

## Hồ sơ và đăng ký ngày 04/12/2026

Trong Chromium ở chiều rộng 320, 375 và 414 điểm, một thành viên điểm danh tại sự kiện của người tổ chức trên Supabase kiểm thử. Khi người tổ chức lưu số cân bằng 0 rồi đính chính thành 12,5 kg, biểu đồ tháng hiển thị lần lượt 0 kg và 12,5 kg. Chuyển sang XP cho thấy 160 XP của thành viên. Mục kg dẫn tới lịch sử điểm danh, mục XP mở lịch sử điểm. Tài khoản mới hiển thị thông báo khi chưa có phép cân. [Ảnh biểu đồ trên khổ 414 điểm](visual-evidence/profile-cleanup-weight-414.png) · [Bài kiểm thử](../../frontend/tests/web/mobile_feedback.py)

Màn đăng ký báo lỗi ngay dưới ô nhập và bỏ thông báo khi người dùng sửa ô đó. Nút gửi cao 50 điểm, chữ trắng trên nền xanh đậm có tỷ lệ tương phản 6,02∶1. Trong lượt thử bằng tiếng Việt và tiếng Anh, người dùng có thể sửa email, mật khẩu rồi tạo tài khoản trong Supabase kiểm thử. [Ảnh tiếng Việt ở 320 điểm](visual-evidence/signup-validation-vi-320.png) · [Bài kiểm thử hai ngôn ngữ](../../frontend/tests/web/languages.py)

Khi API trả lỗi, người dùng vẫn bấm được tab Sự kiện, mở bộ lọc, đóng bộ lọc và thử tải lại. Màn chỉ đường hiển thị và cho chọn cả bốn phương tiện bằng tiếng Việt ở 320 điểm. Trình duyệt đã rà chữ trên 109 màn mở trực tiếp ở chiều rộng 320 và 414 điểm, theo cả hai ngôn ngữ. [Thử mất kết nối](../../frontend/tests/web/smoke.py) · [Bản đồ và phương tiện](../../frontend/tests/web/map_events.py) · [Kiểm tra chữ](../../frontend/tests/web/phone_typography.py)

Trên máy chạy Metro, lệnh `npm run phone` mất 52,8 giây đến khi gói iOS sẵn sàng với bộ nhớ đệm mới và 5,8 giây khi chạy lại. Trong mỗi trường hợp đã tải ba lần qua loopback. Gói JavaScript nén là 815.579 byte, thời gian truyền từ 0,28 đến 0,50 giây. Phép đo ở bản `62dd40c` dùng API kết nối Supabase của lớp. Thời gian từ quét QR đến khi nhìn thấy bản đồ trên Wi-Fi ở lớp vẫn cần đo trên iPhone cầm tay. [Lệnh khởi động](../../scripts/phone.mjs) · [Bản Android Expo Go đã thử](https://github.com/imnothoan/Ocean-Project/actions/runs/47318894419)

## Đợt kiểm thử ngày 03/12/2026

Ứng dụng mở qua `App.tsx` và `DesignApp.tsx`. Thiết kế High-Fidelity có 116 màn hình sản phẩm và 5 trạng thái logo. Bài nộp dùng Expo Go SDK 58. Cam kết ủng hộ được ghi dưới tài khoản thành viên, có lịch sử riêng và giấy ghi nhận PDF.

### iPhone 11 trên Expo Go

Ảnh trong album được chụp trên iOS 18.5 ở 414 × 896 điểm. Bộ kiểm thử mở được 109 route và xác nhận đúng màn. Bảy màn kết quả được mở sau khi hoàn tất thao tác tương ứng, gồm cam kết và giấy ghi nhận, báo cáo, điểm danh, chứng nhận đóng góp, tác động của báo cáo đã duyệt và tiến độ cấp độ. Cả năm trạng thái logo xuất hiện theo thứ tự trong video. Có 26 ảnh chụp trong luồng thao tác, 90 ảnh mở qua route và 5 ảnh trích từ video. Mỗi ảnh có kích thước 828 × 1792 pixel.

Video đổi qua năm tab ghi nhận khoảng cách dưới thanh điều hướng là 40 điểm và giữ được nội dung trong các mẫu video ở 12 khung hình mỗi giây. Màn đăng ký đã tạo được tài khoản mới, vào thẳng trang sửa hồ sơ. Luồng báo cáo chọn ảnh qua bộ chọn của iOS và đọc lại được tệp đã tải từ Storage bằng chính tài khoản gửi. Các luồng cam kết, điểm danh, tra cứu kiến thức cỡ chữ lớn, biểu đồ và so sánh hai khu vực đều chạy trong cùng lượt kiểm thử.

[Xem album iPhone 11](PHONE_REVIEW.pdf) · [Tải ảnh gốc, video và CSV từ GitHub Actions](https://github.com/imnothoan/Ocean-Project/actions/runs/46927818734) · [Mã nguồn đã chạy](https://github.com/imnothoan/Ocean-Project/commit/6072a7d05199ff57359f202623866067bf91fe27)

### Android và bố cục màn hình nhỏ

Android Expo Go đã mở bản đồ, điểm quan trắc có nguồn, màn chỉ đường, bộ lọc sự kiện, hướng dẫn phân loại rác và mục loài có nguồn GBIF. Artifact đính kèm có 7 ảnh và cây giao diện Android. [Kết quả Android](https://github.com/imnothoan/Ocean-Project/actions/runs/46927821658)

Ở chiều rộng 320, 375 và 414 điểm trên Chromium, bài thử chuyển qua năm tab hai lần. Cùng một thanh điều hướng được giữ trên màn hình và bản đồ vẫn dùng cùng một view khi quay lại. Ở 320 và 414 điểm, tài khoản khách hiện dòng “100 XP to Sprout” cỡ 15, thanh XP ở 0 và các phần hành trình cùng phần thưởng xếp đúng thứ tự. Bài thử lọc Cleanup và mở được huy hiệu Report Guardian. Với cài đặt Giảm chuyển động, nội dung đổi tab trực tiếp. Khi bật chuyển động, tọa độ màn Sự kiện trên khổ 414 điểm dịch từ 414 về 0.

Trong cùng đợt kiểm thử ở 320 và 414 điểm, tài khoản thành viên đính kèm rồi bỏ ảnh, gửi báo cáo với ảnh riêng và bổ sung bằng chứng. Tài khoản có quyền xét duyệt cập nhật trạng thái, thành viên mở được thông báo, ảnh kết quả và chứng nhận điểm danh. Người tổ chức còn tạo sự kiện gắn với chiến dịch, mở chiến dịch từ sự kiện và bỏ liên kết thành công. Các thao tác này dùng GoTrue, PostgREST, Storage và PostgreSQL kiểm thử trên máy.

[Báo cáo, duyệt và điểm danh](../../frontend/tests/web/fieldwork.py) · [Sự kiện và cam kết](../../frontend/tests/web/event_campaign.py)

### Bảng tổng quan cộng đồng

Ở bản trước, ba vùng chạm phía trên bản đồ chỉ cao 16–25 điểm ở các chiều rộng đã đo. Một lượt Expo Go vẫn đứng ở trang tổng quan sau khi chạm **Trends**. Bản `d85a143` đặt các nút **Mở bản đồ**, **Xu hướng** và **Bờ biển** trong một hàng có vùng chạm tối thiểu 44 × 44 điểm. Bài thử chạm từng nút và xác nhận màn đích trên khổ 320, 375 và 414 điểm. Bản đồ và mục hoạt động phía dưới có thể dịch xuống khi nhãn cần thêm chỗ. Ghim xanh cho biết khu vực chỉ có quan trắc đã công bố, với số lượng lấy từ Supabase.

[Thiết kế bảng tổng quan](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/?node-id=311-488) · [Kiểm thử từ hồ sơ đến biểu đồ](../../frontend/tests/web/profile_activity.py)

### Chọn loài và gửi báo cáo sinh vật

Ô tìm kiếm trong frame chọn loài nhận cả tên thường và tên khoa học. Ở chiều rộng 320 và 414 điểm, bài thử tìm đồi mồi bằng “Eretmochelys”, xóa tìm kiếm, mở thư viện, rồi chọn cá voi xanh bằng “Balaenoptera musculus”. Tài khoản gửi đọc lại được loài, ghi chú, thời gian và tọa độ đã lưu từ Supabase kiểm thử. Khi thành viên giữ tắt công tắc chia sẻ vị trí, danh sách ghim công khai không có báo cáo đó.

[Frame chọn loài trong Figma](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/?node-id=230-2029) · [Kiểm thử gửi và đọc lại báo cáo](../../frontend/tests/web/fieldwork.py)

### Đội tham gia và trò chuyện tại sự kiện

Hai tài khoản trong Supabase kiểm thử đã gửi và nhận tin ngay khi cả hai đang mở cuộc trò chuyện. Ở chiều rộng 320 và 414 điểm, ô soạn giữ nguyên vị trí khi đọc tin từ ngày trước. Bài thử tạo 42 tin, gồm 40 tin trùng thời điểm, để kiểm tra việc mở thêm lịch sử. Từ nút ba chấm, người tham gia mở được chi tiết sự kiện, tìm người tổ chức bằng tên tiếng Việt và nhắc tên họ trong nhóm mà vẫn giữ nội dung đang soạn. Danh sách chung hiển thị tên hồ sơ và vai trò. Tên khai trong đơn, email và số điện thoại được giữ trong hồ sơ đăng ký riêng.

[Kiểm thử với hai tài khoản](../../frontend/tests/web/event_chat.py) · [Phân quyền danh sách thành viên](../../backend/tests/sql/event_team.sql) · [Kiểm tra cỡ chữ trên 109 màn](../../frontend/tests/web/phone_typography.py)

### Prototype, cỡ chữ và dữ liệu nhập

Đã đọc 121 frame trong trang High-Fidelity bằng Figma Plugin API. Các frame có tổng cộng 233 hành động chuyển đến node và 72 hành động quay lại, tạo 207 cặp màn khác nhau. Trong Figma, nút “Report another issue” trỏ vào section “Main”. Trong ứng dụng, nút này mở màn chọn loại báo cáo. [Nút trong Figma](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/?node-id=1253-557) · [Luồng sau khi xử lý báo cáo](../../frontend/src/features/design/ReportUpdates.tsx)

Đã đo khung chữ trên 109 màn mở trực tiếp ở chiều rộng 320 và 414 điểm, bằng tiếng Anh và tiếng Việt (436 lượt kiểm tra). Sau khi sửa nhãn cân rác trên trang quản trị, các nhãn và giá trị được kiểm tra nằm trong khung ở cả hai chiều rộng. Bài đăng dài có phần xem trước, chạm vào bài để đọc toàn văn.

Trên database kiểm thử riêng, thành viên mới lưu hai sở thích, mở lại hồ sơ và phát hành bài với chủ đề đã chọn. Chính tài khoản đó đọc được hai sở thích và chủ đề qua PostgREST. Cũng ở hai chiều rộng trên, bài thử hoàn thành đăng ký, lưu cam kết, đăng xuất, đăng nhập lại và mở giấy ghi nhận cũ. Luồng tình nguyện viên có người xét duyệt riêng, ba bài học và kết quả bài kiểm tra được lưu. [Kiểm tra lựa chọn đã lưu](../../frontend/tests/ios/backend/member_choices.py) · [Cam kết ủng hộ](../../frontend/tests/web/pledges.py) · [Tập huấn](../../frontend/tests/web/volunteer_training.py)

### Khởi động khi mạng chậm

Bản đồ mở trong lúc Expo tải bốn kiểu chữ Afacad Flux và Supabase khôi phục phiên. Ba màn theo dõi, chỉnh sửa và bổ sung báo cáo mới yêu cầu hai kiểu chữ Inter. Lần mở bản đồ đầu tiên bớt tải ba tệp font với tổng dung lượng gốc 898.592 byte. Trên Chromium cùng cấu hình điện thoại, khi chủ động làm chậm các font phụ 5 giây, bản trước hiện bản đồ sau 7,34 giây và bản mới sau 2,46 giây. Khi một font chính tải lỗi, bản mới vẫn mở được bộ lọc bản đồ. Bài thử cũng giữ yêu cầu làm mới phiên của một tài khoản thật, mở bản đồ rồi thả yêu cầu và xác nhận tài khoản vẫn vào được hồ sơ. Thời gian từ lúc quét QR trên Wi-Fi của iPhone cầm tay cần đo trên thiết bị đó.

[Kiểm tra lúc mở app](../../frontend/tests/web/phone_startup.py)

Trên bản `9a478ac`, thời gian từ lúc chạy `npm run phone` đến khi hiện `iOS bundle ready` là 14,02 giây với thư mục cache mới và 3,01 giây khi dùng lại cache. Dependencies đã được cài trước hai phép đo. Gói iOS dài 5.661.220 byte. Bốn lần tải lại trên cùng máy mất 0,13–0,28 giây. Thời gian từ khi quét QR đến lúc mở bản đồ trên Wi-Fi của người dùng cần đo trên điện thoại cầm tay.

### Logo và nút mở bản đồ

Ở ảnh iPhone trước khi sửa, phần chữ tối của BlueCitizen kết thúc tại điểm 347 khi quy về khung 393 × 852. Trong Figma, mép chữ dừng ở điểm 330. Ứng dụng dùng nét chữ hai màu xuất từ riêng lớp logo gốc. Trên khổ 393 và 414 điểm, cả hai phần chữ nằm đúng vị trí khi chủ động làm lỗi các yêu cầu tải font. Người dùng có thể chạm **Mở bản đồ** ngay trong hoạt ảnh. Khi bật **Giảm chuyển động**, ứng dụng mở bản đồ trực tiếp.

[Chữ gốc trong Figma](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/?node-id=949-283) · [Đo nét chữ trong video iPhone](../../frontend/tests/ios/startup_frames.py) · [Thử bỏ qua hoạt ảnh](../../frontend/tests/web/smoke.py)

### Hai ngôn ngữ trên điện thoại

Trên giao diện ở chiều rộng 320 và 414 điểm, bài thử chuyển ngôn ngữ trên hồ sơ và màn đăng nhập, sửa hồ sơ, tìm kiếm tiếng Việt có dấu, lọc sự kiện, đọc ghi chép cộng đồng rồi mở lại cam kết. Văn bản thành viên nhập, loài đã chọn và mã tham chiếu cam kết giữ nguyên qua lần đổi ngôn ngữ. API công khai của project lớp có bản dịch cho 16 mục kiến thức, mô tả của 7 nhóm, 3 ghi chép biên tập và 1 cập nhật chiến dịch. Khi thử giữ yêu cầu làm mới phiên, ứng dụng mở bản đồ trước rồi tự vào đúng hồ sơ từ liên kết ban đầu khi máy chủ cấp lại phiên.

[Kiểm thử ngôn ngữ](../../frontend/tests/web/languages.py) · [Kiểm thử mở ứng dụng](../../frontend/tests/web/phone_startup.py)

### Duyệt báo cáo trên điện thoại

Hai tài khoản riêng đã gửi và duyệt báo cáo ở chiều rộng 320 và 414 điểm. Người duyệt tiếp nhận một báo cáo rồi đánh dấu đã xử lý. Với báo cáo thứ hai, người duyệt chọn **Ảnh không rõ**, gặp lỗi mạng rồi gửi lại được với đúng lý do đã chọn. Khi máy chủ xác nhận, danh sách phản ánh quyết định ngay cả khi lần tải lại dữ liệu còn đang chờ. Tài khoản gửi đọc được lý do trong thông báo và trang theo dõi bằng cả tiếng Việt và tiếng Anh.

[Hai tài khoản và các tình huống mạng](../../frontend/tests/web/review_language.py) · [Luồng duyệt trên iPhone](../../frontend/tests/ios/report-review-vi.yaml)

### Kết nối và bản dựng

- Supabase lớp bật đăng ký bằng mật khẩu và tự xác nhận email. GoTrue ở môi trường kiểm thử cấp phiên ngay, chấp nhận đăng nhập lại và không gửi thư xác nhận. Các thao tác ghi dùng database riêng cho lượt thử.
- Trên project lớp, public API trả về 13 quan trắc ven biển, 16 mục kiến thức và một bảng cam kết. Tại thời điểm kiểm tra chưa có sự kiện công khai hoặc số cân rác được xác minh. Các bộ lọc và biểu đồ đọc kết quả này trực tiếp.
- Đã đối chiếu toàn bộ 37 migration giữa repo và lịch sử của project lớp. Phiên bản, tên và nội dung SQL đều khớp sau khi chuẩn hóa khoảng trắng và dấu chấm phẩy cuối tệp. Cả 13 bộ SQL chạy đạt trên PostgreSQL riêng và hoàn tác dữ liệu kiểm thử. Security Advisor có một cảnh báo về tùy chọn soát mật khẩu bị lộ.
- TypeScript đạt, Vitest có 48 bài đạt và Expo Doctor đạt 20/20. Expo đã xuất bundle Hermes iOS và Android.

[Kiểm thử SQL](../../backend/tests/sql) · [Quy trình iPhone](../../frontend/tests/ios/run.sh) · [Quy trình Android](../../frontend/tests/android/guest.py) · [Danh mục frame](FIGMA_SCREEN_INVENTORY.md)

## Đợt kiểm thử trên trình duyệt ngày 27/11/2026

Ứng dụng mở từ `App.tsx` qua `DesignApp.tsx`, dùng Expo SDK 58 và Supabase. Có 116 màn hình sản phẩm cùng 5 trạng thái logo từ trang High-Fidelity trong Figma. Cả 121 frame đã có ảnh Expo Web để đối chiếu và đều xuất hiện trong ít nhất một kịch bản chạy qua giao diện. Ở thời điểm 27/11, đợt kiểm thử này dùng Chromium.

[Mã nguồn ứng dụng đã kiểm tra · 48206f6](https://github.com/imnothoan/Ocean-Project/commit/48206f6b093d1d40da76afe42c86396d00f7a5a8) · [Xem 50 trang ảnh giao diện](VISUAL_REVIEW.pdf) · [Tra cứu bằng Figma node ID hoặc tên component](SCREEN_CHECKS.csv) · [Mở trang High-Fidelity](https://www.figma.com/design/cyGGjt8PNXwgQi2v9k2u7B/Hoan---OP---GPT-Code?node-id=101-2721)

## Bản đồ và bảng lọc

Ở 320 và 414 điểm, bài thử dùng thao tác chạm và vuốt lên tay nắm của bảng Sự kiện, vuốt xuống trên bảng Bản đồ và xác nhận lựa chọn nháp được bỏ. Áp dụng và xóa bộ lọc thay đổi danh sách. Sau khi cấp quyền vị trí, danh sách xếp đủ 13 quan trắc nghiên cứu ở Đà Nẵng theo khoảng cách và mở được màn chỉ đường. Phép thử này chạy trên Chromium di động với dịch vụ Supabase riêng.

[Kiểm thử thao tác và khoảng cách](../../frontend/tests/web/map_events.py)

## Luồng cam kết của bài nộp

Trên giao diện ở chiều rộng 414 và 320 điểm, một tài khoản mới đăng ký bằng mật khẩu, lưu một cam kết có tên và lời nhắn, lọc lịch sử theo ngày, đăng xuất rồi đăng nhập lại. Cả hai lần thử đều mở đúng mã cam kết sau khi đăng nhập lại. Các lần ghi dùng GoTrue, PostgREST và PostgreSQL thật của môi trường kiểm thử riêng. Kiểm tra quyền trên project của lớp xác nhận thành viên khác không đọc được cam kết riêng, và thành viên không thể tự đánh dấu đã thanh toán. Các tác vụ thử quyền được hoàn tác.

[Kiểm thử giao diện cam kết](../../frontend/tests/web/pledges.py) · [Kiểm thử quyền trong database](../../backend/tests/sql/campaign_pledges.sql)

## Cách xem và chạy

- Tải PDF rồi bấm vào ảnh để mở đúng frame Figma. Phụ lục có ảnh khi gửi báo cáo kèm hai ảnh, bình luận, điểm danh, ghi tổng kết và dùng app ở bốn chiều rộng.
- Trong thư mục repo, chạy `npm ci` và `npm run phone`. Điện thoại dùng Expo Go tương thích SDK 58 và cùng Wi-Fi với máy tính. Quét QR do terminal tạo. Để thử trên trình duyệt, dùng `npm run web`.
- Từ bản đồ, nút dấu cộng mở báo cáo. Tab Community mở bài viết. Tab lịch mở sự kiện. Tab hồ sơ cho phép đăng ký hoặc đăng nhập, xem điểm, bài đã lưu và lịch sử cá nhân.
- Chủ sự kiện xem đăng ký và mở mã điểm danh trong phần quản lý sự kiện. Thành viên được duyệt có thể nhập mã. Trang quản trị chỉ mở với tài khoản đã được cấp `app_metadata.role = admin` ở phía máy chủ. Bài thử dùng ba tài khoản riêng cho thành viên, người tổ chức và quản trị.
- App khôi phục mật khẩu bằng liên kết đặt lại hoặc mã Supabase gửi qua email. Luồng đăng ký, xác nhận và khôi phục đã được thử với GoTrue và hộp thư Mailpit của môi trường kiểm thử riêng.

## Các thao tác đã kiểm tra

| Luồng | Kết quả quan sát trên giao diện web |
|---|---|
| Tài khoản, hồ sơ | Đăng ký, nhận thư, xác nhận, sửa tên, tải lên rồi xóa ảnh riêng. Tải lại trang vẫn còn phiên. Sau khi đăng xuất và đặt mật khẩu mới, đăng nhập lại thành công. Tài khoản thành viên bị chặn ở trang quản trị. |
| Cộng đồng | Đăng bài có ảnh, thích bài và gửi bình luận. Tham gia nhóm, mở danh sách thành viên, tìm hồ sơ, theo dõi rồi bỏ theo dõi. Mở màn chia sẻ từ bài đã đăng. |
| Báo cáo ô nhiễm | Đính kèm hai ảnh, thử tiếp tục khi còn thiếu địa điểm, nhập vị trí, chọn mức độ và loại rác, xem lại rồi gửi. Mã rút gọn vừa khung và chia sẻ đúng định danh đầy đủ. Chủ báo cáo sửa nội dung, bổ sung bằng chứng và theo dõi trạng thái. |
| Sinh vật và bản đồ | Dùng vị trí do trình duyệt mô phỏng, gửi quan sát sinh vật rồi tìm lại trên bản đồ. Đã thử quyền vị trí bị từ chối, bộ lọc, chú giải, chi tiết địa điểm và màn chỉ đường. |
| Xử lý báo cáo | Quản trị nhận báo cáo, chuyển sang đang xử lý rồi đánh dấu đã giải quyết. Luồng từ chối yêu cầu lý do. Thành viên đọc thông báo, lịch sử và kết quả bằng tài khoản của mình. |
| Sự kiện | Tạo qua bốn bước, sửa, tìm sự kiện, đổi tháng và ngày trên lịch. Thành viên đăng ký, chủ sự kiện duyệt. Mã sai bị từ chối, mã đúng ghi nhận lượt điểm danh và mở chứng nhận. Khi trình duyệt từ chối camera, ô nhập mã vẫn sử dụng được. |
| Sau sự kiện | Checklist cập nhật được. Hai tài khoản đọc được tin nhắn đã gửi. Thành viên ghi phản hồi. Người tổ chức kết thúc sự kiện, lưu ảnh tổng kết, 12 kg thu gom và 8 kg có thể tái chế vào dữ liệu thử. Màn tác động đọc lại các con số đó. |
| Tình nguyện | Nộp đơn bằng tài khoản thử đủ tiêu chí. Quản trị duyệt, thành viên học tuần tự ba bài, hoàn thành sáu mục an toàn và làm bài kiểm tra mười câu. Tiến độ lưu trên Supabase. |
| Kiến thức và thành tích | Tìm và lọc danh mục, đọc chi tiết, lưu và bỏ lưu bài, hoàn thành hướng dẫn và bài phân loại. Tham gia rồi rời bảng xếp hạng. Đã mở lịch sử điểm, huy hiệu theo loại, chi tiết cấp độ và phần thưởng. Một lượt thích và một bình luận trên cùng bài được tính một lần vào nhiệm vụ trong ngày. |
| Tác động | Chọn địa điểm từ bản đồ, tra và so sánh vùng, mở xu hướng và thành phần rác. Tải được CSV, PNG và mở tài liệu PDF của chức năng in trên web. PDF của hệ điều hành và bảng chia sẻ native còn chờ thử trên điện thoại. |
| Quyên góp | Chọn chiến dịch thứ hai, lưu cam kết `pending` và tìm lại đúng chiến dịch trong lịch sử tài khoản. Kiểm tra chứng nhận và in bằng một bản ghi đã xác nhận được tạo riêng cho bài thử. Bản chạy hiện chưa kết nối cổng thanh toán. |
| Trạng thái tải, lỗi và bố cục | Khi API sự kiện trả lỗi, app hiện nút thử lại và tải được dữ liệu khi kết nối phục hồi. Kiểm tra điều hướng, cuộn và nhập nội dung ở 320, 393, 430 và 768 px. Năm trạng thái logo xuất hiện tuần tự trước bản đồ khi khởi động bản phát hành. |

## Bằng chứng và phạm vi

Bộ ảnh dùng một đường vào dành riêng cho kiểm tra để chọn frame, cùng component, bộ điều khiển và dữ liệu Supabase của app. Vùng an toàn được mô phỏng ở khung 393 × 852 px. Mỗi dòng CSV ghi node Figma, component, kịch bản web và trạng thái thiết bị. Các kịch bản được chạy riêng qua giao diện app, gồm cả những màn cần đăng nhập, chọn một bản ghi hoặc có vai trò cụ thể.

Cột `mean_rgb_difference` lấy trung bình chênh lệch ba kênh màu trong vùng nội dung y=59…819, sau khi đưa cả hai ảnh về 70 × 138 px. Giá trị 0 là trùng màu trong phép đo này. Chữ và ảnh do người dùng cung cấp, số liệu, bản đồ trực tuyến, trạng thái trống và phần nội dung nằm dưới vùng nhìn đều ảnh hưởng việc đọc kết quả. PDF chỉ chứa ảnh ứng dụng. Từng frame Figma gốc mở qua liên kết.

Bộ ảnh dùng tài khoản thành viên, người tổ chức và quản trị trên dữ liệu lớp học tách biệt. Các luồng ghi dữ liệu sử dụng Auth, PostgreSQL, PostgREST và Storage chạy thật trong môi trường này. Với project Supabase của lớp, bản web phát hành đã khởi động tới bản đồ, mở tab sự kiện và đọc thành công bốn API công khai. Quyền truy cập và thay đổi trạng thái cũng được thử bằng giao dịch SQL hoàn tác.

## Bản dựng và database

| Kiểm tra | Kết quả |
|---|---|
| Cài đúng lockfile, TypeScript | `npm ci`, `npm run typecheck` đạt |
| Kiểm thử tự động | 20/20 test đạt qua `npm test` |
| Tương thích SDK | 20/20 mục đạt qua `npx expo-doctor` |
| Bản xuất Release | `npx expo export --platform all` xuất hai bundle Hermes cho iOS, Android và bản web có thể mở bằng HTTP |
| Migration | 21/21 bản ghi trong repo khớp project lớp theo version, tên và nội dung SQL đã chuẩn hóa |
| SQL | Sáu bộ kiểm tra giao dịch có `ROLLBACK` đạt trên database thử và project lớp. Bao gồm quyền sở hữu, quản trị, giới hạn người tham gia, tập huấn, điểm học tập và nhiệm vụ hỗ trợ bài viết theo ngày |
| Supabase Security Advisor | Không có cảnh báo nào tại lần kiểm tra ngày 27/11/2026 |

[Migration và hướng dẫn cho database mới](../../supabase/README.md) · [Sáu bộ kiểm tra SQL](../../backend/tests/sql)

### Chạy lại kiểm tra trình duyệt

Mở bản web bằng `npm run web`. Lệnh dưới dùng Python và Playwright để kiểm tra chuỗi khởi động, điều hướng, nhập bản nháp ở bốn kích thước và khôi phục sau lỗi API. Truyền URL Metro in ra terminal.

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/web/smoke.py http://localhost:8081
```

[Mã kiểm thử trình duyệt](../../frontend/tests/web/smoke.py)

## Phần cần nghiệm thu tiếp

- Dùng máy cầm tay để nghiệm thu bàn phím của người dùng, camera quét QR ngoài hiện trường, vị trí GPS thật và bảng chia sẻ tệp của hệ điều hành.
- Đối chiếu trên thiết bị các màn có chênh lệch lớn ở danh sách sự kiện cá nhân, tổng kết sự kiện, bản đồ và phân tích. Những màn này thay hình và số mẫu bằng dữ liệu của tài khoản.
- 29 ảnh mẫu từng được giữ lại ở bước xét duyệt công khai. Những vị trí đã có nguồn dữ liệu dùng ảnh tải lên theo quyền. Các vị trí chưa có ảnh hiển thị trạng thái trống hoặc chữ cái đại diện. Một số trường thông tin thiết bị và bằng chứng chưa có nguồn đo. Danh sách node gốc được giữ trong hồ sơ bàn giao.

[Danh sách trường và ảnh đã xử lý](PUBLICATION_GAPS.json)
