import { describe, expect, it } from 'vitest';
import { cityParam, findRegion, inBounds, inRegion, namesRegion, normalizePlace, regions } from '../src/modules/impact/regions.js';

const region = (id: string) => findRegion(id)!;
const point = (latitude: number, longitude: number) => ({ latitude, longitude });

describe('province-level regions', () => {
  it('lists the 34 units of Resolution 202/2025/QH15 once each', () => {
    expect(regions).toHaveLength(34);
    expect(new Set(regions.map((r) => r.id)).size).toBe(34);
    expect(regions.filter((r) => r.kind === 'city').map((r) => r.id).sort()).toEqual(
      ['can-tho', 'da-nang', 'ha-noi', 'hai-phong', 'ho-chi-minh', 'hue'],
    );
    for (const r of regions) {
      const [[s, w], [n, e]] = r.bounds;
      expect(s < n && w < e, r.id).toBe(true);
      expect(inBounds(r, point(...r.center)), r.id).toBe(true);
    }
  });

  it('keeps points inside the box of the unit', () => {
    expect(inBounds(region('da-nang'), point(16.061, 108.247))).toBe(true); // My Khe
    expect(inBounds(region('da-nang'), point(15.88, 108.338))).toBe(true); // Hoi An, former Quang Nam
    expect(inBounds(region('khanh-hoa'), point(12.238, 109.196))).toBe(true); // Nha Trang
    expect(inBounds(region('ho-chi-minh'), point(10.346, 107.084))).toBe(true); // Vung Tau
    expect(inBounds(region('quang-ninh'), point(20.951, 107.08))).toBe(true); // Ha Long
    expect(inBounds(region('da-nang'), point(12.238, 109.196))).toBe(false);
    expect(inBounds(region('khanh-hoa'), point(8.65, 111.92))).toBe(false); // Truong Sa is clipped off
  });

  it('matches typed places without diacritics or by former names', () => {
    expect(normalizePlace('  Bãi biển Đà Nẵng!  ')).toBe('bai bien da nang');
    expect(namesRegion(region('da-nang'), 'da nang')).toBe(true);
    expect(namesRegion(region('da-nang'), 'Phố cổ Hội An, Quảng Nam')).toBe(true);
    expect(namesRegion(region('ho-chi-minh'), 'Bai Sau, Vung Tau')).toBe(true);
    expect(namesRegion(region('hue'), 'Huevos')).toBe(false); // whole words only
    expect(namesRegion(region('da-nang'), 'Nha Trang')).toBe(false);
    expect(namesRegion(region('da-nang'), '')).toBe(false);
  });

  it('uses the map point when there is one, otherwise the names', () => {
    const daNang = region('da-nang');
    expect(inRegion(daNang, point(12.238, 109.196), 'Da Nang')).toBe(false);
    expect(inRegion(daNang, null, '', 'Son Tra')).toBe(true);
    expect(inRegion(daNang, null, 'somewhere')).toBe(false);
  });

  it('reads the city query', () => {
    expect(cityParam(undefined)).toBeNull();
    expect(cityParam('')).toBeNull();
    expect(cityParam('all')).toBeNull();
    expect(cityParam('da-nang')).toBe(findRegion('da-nang'));
    expect(() => cityParam('atlantis')).toThrow(/Unknown city/);
    expect(() => cityParam(['da-nang'])).toThrow(/Unknown city/);
  });
});
