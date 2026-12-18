// Vietnam's 34 province-level units, used to filter the admin overview (Q-36) by place.
//
// Units: Resolution 202/2025/QH15 of the National Assembly on rearranging province-level
// administrative units, in force from 2025-07-01 (6 centrally-run cities + 28 provinces).
// Bounds: bounding boxes of the OpenStreetMap administrative boundaries via Nominatim, read
// 2026-12-17 (© OpenStreetMap contributors, ODbL). Khanh Hoa, Lam Dong and Ho Chi Minh City
// are clipped to the mainland coast so far islands (Truong Sa, Phu Quy, Con Dao) do not
// stretch them across the sea. A point belongs to every unit whose box holds it: boxes
// overlap near borders, which is accepted for a dashboard filter.

import { HttpError } from '../../middleware/errors.js';

export type LatLon = [number, number];
export type Bounds = [LatLon, LatLon];
export type Region = {
  id: string;
  name: string;
  kind: 'city' | 'province';
  /** [[south, west], [north, east]] */
  bounds: Bounds;
  center: LatLon;
  /** Former units and well-known places, matched against typed locations. */
  aliases: string[];
};

type Raw = [id: string, name: string, kind: Region['kind'], southWest: LatLon, northEast: LatLon, center: LatLon, aliases: string[]];

const raw: Raw[] = [
  ['ha-noi', 'Hà Nội', 'city', [20.5645, 105.2890], [21.3854, 106.0200], [21.0283, 105.8540], ['Ha Noi', 'Hanoi', 'Hà Tây', 'Hoàn Kiếm']],
  ['hue', 'Huế', 'city', [15.9949, 107.0343], [17.1109, 108.4806], [16.4637, 107.5909], ['Thừa Thiên Huế', 'Thua Thien Hue', 'Lăng Cô', 'Thuận An']],
  ['hai-phong', 'Hải Phòng', 'city', [19.9178, 106.1242], [21.2370, 107.9519], [20.8449, 106.6881], ['Hai Phong', 'Haiphong', 'Hải Dương', 'Cát Bà', 'Đồ Sơn']],
  ['da-nang', 'Đà Nẵng', 'city', [14.9514, 107.2109], [16.3340, 109.0236], [16.0544, 108.2022], ['Da Nang', 'Danang', 'Quảng Nam', 'Hội An', 'Tam Kỳ', 'Sơn Trà', 'Mỹ Khê', 'Cù Lao Chàm']],
  ['ho-chi-minh', 'TP. Hồ Chí Minh', 'city', [10.0000, 105.9769], [11.5016, 107.6000], [10.7769, 106.7009], ['Hồ Chí Minh', 'Ho Chi Minh', 'HCM', 'TPHCM', 'Sài Gòn', 'Saigon', 'Bình Dương', 'Bà Rịa', 'Vũng Tàu', 'Côn Đảo', 'Cần Giờ']],
  ['can-tho', 'Cần Thơ', 'city', [8.7025, 105.2257], [10.3252, 106.4538], [10.0341, 105.7880], ['Can Tho', 'Sóc Trăng', 'Hậu Giang', 'Vị Thanh', 'Ninh Kiều']],
  ['cao-bang', 'Cao Bằng', 'province', [22.3569, 105.2667], [23.1188, 106.8376], [22.6657, 106.2580], ['Cao Bang']],
  ['dien-bien', 'Điện Biên', 'province', [20.8927, 102.1439], [22.5479, 103.5988], [21.3860, 103.0170], ['Dien Bien']],
  ['ha-tinh', 'Hà Tĩnh', 'province', [17.9096, 105.1035], [18.7670, 106.7537], [18.3428, 105.9057], ['Ha Tinh', 'Thiên Cầm']],
  ['lai-chau', 'Lai Châu', 'province', [21.6861, 102.3206], [22.8139, 103.9858], [22.3964, 103.4582], ['Lai Chau']],
  ['lang-son', 'Lạng Sơn', 'province', [21.3252, 106.0954], [22.4615, 107.3641], [21.8530, 106.7610], ['Lang Son']],
  ['nghe-an', 'Nghệ An', 'province', [18.5521, 103.8746], [20.0024, 106.2645], [18.6796, 105.6813], ['Nghe An', 'Cửa Lò']],
  ['quang-ninh', 'Quảng Ninh', 'province', [20.4646, 106.4392], [21.6635, 108.2086], [20.9510, 107.0800], ['Quang Ninh', 'Hạ Long', 'Ha Long', 'Móng Cái', 'Vân Đồn', 'Cô Tô']],
  ['thanh-hoa', 'Thanh Hóa', 'province', [19.1875, 104.3760], [20.6700, 106.2691], [19.8070, 105.7760], ['Thanh Hoa', 'Sầm Sơn']],
  ['son-la', 'Sơn La', 'province', [20.5730, 103.2123], [22.0307, 105.0253], [21.3270, 103.9140], ['Son La']],
  ['tuyen-quang', 'Tuyên Quang', 'province', [21.4976, 104.3343], [23.3927, 105.5983], [21.8180, 105.2110], ['Tuyen Quang', 'Hà Giang', 'Ha Giang']],
  ['lao-cai', 'Lào Cai', 'province', [21.3259, 103.5294], [22.8449, 105.1004], [22.4860, 103.9710], ['Lao Cai', 'Yên Bái', 'Yen Bai', 'Sa Pa']],
  ['thai-nguyen', 'Thái Nguyên', 'province', [21.3265, 105.4311], [22.7414, 106.2470], [21.5940, 105.8480], ['Thai Nguyen', 'Bắc Kạn', 'Bac Kan']],
  ['phu-tho', 'Phú Thọ', 'province', [20.3054, 104.8143], [21.7196, 105.8571], [21.3220, 105.4020], ['Phu Tho', 'Việt Trì', 'Vĩnh Phúc', 'Vinh Phuc', 'Vĩnh Yên', 'Hòa Bình', 'Hoa Binh']],
  ['bac-ninh', 'Bắc Ninh', 'province', [20.9693, 105.8806], [21.6263, 107.0336], [21.1860, 106.0760], ['Bac Ninh', 'Bắc Giang', 'Bac Giang']],
  ['hung-yen', 'Hưng Yên', 'province', [20.0772, 105.8953], [21.0070, 107.1193], [20.6460, 106.0510], ['Hung Yen', 'Thái Bình', 'Thai Binh']],
  ['ninh-binh', 'Ninh Bình', 'province', [19.4111, 105.5417], [20.7044, 106.9524], [20.2500, 105.9750], ['Ninh Binh', 'Hà Nam', 'Ha Nam', 'Phủ Lý', 'Nam Định', 'Nam Dinh']],
  ['quang-tri', 'Quảng Trị', 'province', [16.3022, 105.6077], [18.1316, 107.6920], [16.8160, 107.1000], ['Quang Tri', 'Đông Hà', 'Quảng Bình', 'Quang Binh', 'Đồng Hới', 'Cồn Cỏ']],
  ['quang-ngai', 'Quảng Ngãi', 'province', [13.9217, 107.3354], [15.7973, 109.4632], [15.1200, 108.7920], ['Quang Ngai', 'Kon Tum', 'Lý Sơn', 'Dung Quất']],
  ['gia-lai', 'Gia Lai', 'province', [12.9962, 107.4508], [14.7032, 109.5849], [13.9830, 108.0000], ['Gia Lai', 'Pleiku', 'Bình Định', 'Binh Dinh', 'Quy Nhơn', 'Quy Nhon']],
  ['khanh-hoa', 'Khánh Hòa', 'province', [11.2000, 108.5515], [12.8685, 109.6000], [12.2380, 109.1960], ['Khanh Hoa', 'Nha Trang', 'Cam Ranh', 'Ninh Thuận', 'Ninh Thuan', 'Phan Rang']],
  ['lam-dong', 'Lâm Đồng', 'province', [10.3000, 107.2061], [12.8125, 109.4019], [11.9400, 108.4580], ['Lam Dong', 'Đà Lạt', 'Da Lat', 'Đắk Nông', 'Dak Nong', 'Bình Thuận', 'Binh Thuan', 'Phan Thiết', 'Mũi Né', 'Phú Quý']],
  ['dak-lak', 'Đắk Lắk', 'province', [12.1605, 107.4842], [13.6953, 109.6665], [12.6670, 108.0380], ['Dak Lak', 'Buôn Ma Thuột', 'Phú Yên', 'Phu Yen', 'Tuy Hòa']],
  ['dong-nai', 'Đồng Nai', 'province', [10.5792, 106.4116], [12.2985, 107.5778], [10.9570, 106.8430], ['Dong Nai', 'Biên Hòa', 'Bình Phước', 'Binh Phuoc', 'Đồng Xoài']],
  ['tay-ninh', 'Tây Ninh', 'province', [10.3948, 105.5004], [11.7829, 106.7472], [11.3100, 106.0980], ['Tay Ninh', 'Long An', 'Tân An']],
  ['vinh-long', 'Vĩnh Long', 'province', [9.0801, 105.6819], [10.3403, 106.9934], [10.2540, 105.9720], ['Vinh Long', 'Bến Tre', 'Ben Tre', 'Trà Vinh', 'Tra Vinh']],
  ['dong-thap', 'Đồng Tháp', 'province', [10.1348, 105.1856], [10.9735, 106.9934], [10.4600, 105.6330], ['Dong Thap', 'Cao Lãnh', 'Tiền Giang', 'Tien Giang', 'Mỹ Tho']],
  ['ca-mau', 'Cà Mau', 'province', [8.1791, 103.4821], [9.6375, 106.0553], [9.1770, 105.1500], ['Ca Mau', 'Bạc Liêu', 'Bac Lieu']],
  ['an-giang', 'An Giang', 'province', [8.9946, 103.0522], [10.9623, 105.5756], [10.3860, 105.4350], ['An Giang', 'Long Xuyên', 'Kiên Giang', 'Kien Giang', 'Rạch Giá', 'Phú Quốc', 'Phu Quoc', 'Hà Tiên']],
];

export const regions: Region[] = raw.map(([id, name, kind, southWest, northEast, center, aliases]) => ({
  id,
  name,
  kind,
  bounds: [southWest, northEast],
  center,
  aliases,
}));

const byId = new Map(regions.map((r) => [r.id, r]));
export function findRegion(id: string) {
  return byId.get(id) ?? null;
}

/** The ?city= query: absent, empty or "all" means all of Vietnam; an unknown id is a 400. */
export function cityParam(value: unknown) {
  if (value === undefined || value === '' || value === 'all') return null;
  const found = typeof value === 'string' ? findRegion(value) : null;
  if (!found) throw new HttpError(400, 'Unknown city or province.', 'invalid_city');
  return found;
}

/** Lower case, no diacritics, đ as d, words separated by single spaces. */
export function normalizePlace(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function inBounds(region: Region, point: { latitude: number; longitude: number }) {
  const [[s, w], [n, e]] = region.bounds;
  return point.latitude >= s && point.latitude <= n && point.longitude >= w && point.longitude <= e;
}

/** Whether typed text names the unit or one of its aliases, as whole words, ignoring accents. */
export function namesRegion(region: Region, text: string | null | undefined) {
  if (!text) return false;
  const haystack = ' ' + normalizePlace(text) + ' ';
  return [region.name, ...region.aliases].some((name) => haystack.includes(' ' + normalizePlace(name) + ' '));
}

/** In the unit: by map point when there is one, otherwise by any of the typed place names. */
export function inRegion(region: Region, point: { latitude: number; longitude: number } | null, ...texts: (string | null | undefined)[]) {
  return point ? inBounds(region, point) : texts.some((text) => namesRegion(region, text));
}
