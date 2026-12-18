// Places the Q-36 overview can be filtered by: "All Vietnam" or one of the 34 province-level
// units of Resolution 202/2025/QH15 (in force from 2025-07-01). Ids match
// backend/src/modules/impact/regions.ts, which owns the boundaries; names stay in Vietnamese.

export type RegionChoice = {
  id: string;
  name: string;
  kind: 'city' | 'province';
  /** Former units and well-known places, so "Vũng Tàu" or "Hội An" finds the merged unit. */
  aliases: string[];
};

export const allVietnam = 'all';
export const defaultCity = 'da-nang';

const city = (id: string, name: string, aliases: string[] = []): RegionChoice => ({ id, name, kind: 'city', aliases });
const province = (id: string, name: string, aliases: string[] = []): RegionChoice => ({ id, name, kind: 'province', aliases });

/** Centrally-run cities first, in the order the resolution lists them, then provinces A–Z. */
export const regionChoices: RegionChoice[] = [
  city('ha-noi', 'Hà Nội'),
  city('hue', 'Huế', ['Thừa Thiên Huế']),
  city('hai-phong', 'Hải Phòng', ['Hải Dương']),
  city('da-nang', 'Đà Nẵng', ['Quảng Nam', 'Hội An', 'Tam Kỳ']),
  city('ho-chi-minh', 'TP. Hồ Chí Minh', ['Hồ Chí Minh', 'Sài Gòn', 'Bình Dương', 'Bà Rịa - Vũng Tàu', 'Vũng Tàu', 'Côn Đảo']),
  city('can-tho', 'Cần Thơ', ['Sóc Trăng', 'Hậu Giang']),
  ...[
    province('an-giang', 'An Giang', ['Kiên Giang', 'Phú Quốc', 'Rạch Giá']),
    province('bac-ninh', 'Bắc Ninh', ['Bắc Giang']),
    province('ca-mau', 'Cà Mau', ['Bạc Liêu']),
    province('cao-bang', 'Cao Bằng'),
    province('dak-lak', 'Đắk Lắk', ['Phú Yên', 'Buôn Ma Thuột', 'Tuy Hòa']),
    province('dien-bien', 'Điện Biên'),
    province('dong-nai', 'Đồng Nai', ['Bình Phước', 'Biên Hòa']),
    province('dong-thap', 'Đồng Tháp', ['Tiền Giang', 'Mỹ Tho']),
    province('gia-lai', 'Gia Lai', ['Bình Định', 'Quy Nhơn']),
    province('ha-tinh', 'Hà Tĩnh'),
    province('hung-yen', 'Hưng Yên', ['Thái Bình']),
    province('khanh-hoa', 'Khánh Hòa', ['Ninh Thuận', 'Nha Trang', 'Cam Ranh']),
    province('lai-chau', 'Lai Châu'),
    province('lam-dong', 'Lâm Đồng', ['Đắk Nông', 'Bình Thuận', 'Đà Lạt', 'Phan Thiết', 'Mũi Né']),
    province('lang-son', 'Lạng Sơn'),
    province('lao-cai', 'Lào Cai', ['Yên Bái', 'Sa Pa']),
    province('nghe-an', 'Nghệ An', ['Vinh', 'Cửa Lò']),
    province('ninh-binh', 'Ninh Bình', ['Hà Nam', 'Nam Định']),
    province('phu-tho', 'Phú Thọ', ['Vĩnh Phúc', 'Hòa Bình']),
    province('quang-ngai', 'Quảng Ngãi', ['Kon Tum', 'Lý Sơn']),
    province('quang-ninh', 'Quảng Ninh', ['Hạ Long']),
    province('quang-tri', 'Quảng Trị', ['Quảng Bình', 'Đồng Hới']),
    province('son-la', 'Sơn La'),
    province('tay-ninh', 'Tây Ninh', ['Long An']),
    province('thai-nguyen', 'Thái Nguyên', ['Bắc Kạn']),
    province('thanh-hoa', 'Thanh Hóa', ['Sầm Sơn']),
    province('tuyen-quang', 'Tuyên Quang', ['Hà Giang']),
    province('vinh-long', 'Vĩnh Long', ['Bến Tre', 'Trà Vinh']),
  ].sort((a, b) => a.name.localeCompare(b.name, 'vi')),
];

const byId = new Map(regionChoices.map((r) => [r.id, r]));
export function regionChoice(id: string) {
  return byId.get(id) ?? null;
}

/** Lower case, no diacritics, đ as d, single spaces: "Đà Nẵng" and "da nang" compare equal. */
export function foldPlace(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Units whose name or a former name contains the query, ignoring accents. */
export function searchRegions(query: string) {
  const q = foldPlace(query);
  if (!q) return regionChoices;
  return regionChoices.filter((r) => [r.name, ...r.aliases].some((name) => foldPlace(name).includes(q)));
}

/** A valid saved choice, else the default. */
export function cityOrDefault(value: string | null | undefined) {
  return value === allVietnam || (value && byId.has(value)) ? value : defaultCity;
}

type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};
const key = 'bluecitizen.adminCity';

/** The chosen place, remembered on the device (AsyncStorage; localStorage on the web). */
export function cityPreference(storage: Storage) {
  let city = defaultCity;
  let chosen = false;
  let hydration: Promise<void> | undefined;
  const listeners = new Set<() => void>();
  function publish(next: string) {
    if (next === city) return;
    city = next;
    for (const notify of listeners) notify();
  }
  return {
    read: () => city,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    /** Resolves with the current place, once storage has been read. */
    hydrate() {
      // Storage is read once; every call resolves with the place as it is now,
      // so a read started after choose() asks for the newly chosen place.
      hydration ??= storage
        .getItem(key)
        .then((saved) => {
          if (!chosen) publish(cityOrDefault(saved));
        })
        .catch(() => {});
      return hydration.then(() => city);
    },
    choose(next: string) {
      chosen = true;
      publish(cityOrDefault(next));
      return storage.setItem(key, city).catch(() => {});
    },
  };
}
