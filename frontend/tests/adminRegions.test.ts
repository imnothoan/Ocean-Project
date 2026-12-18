import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  allVietnam,
  cityOrDefault,
  cityPreference,
  defaultCity,
  foldPlace,
  regionChoice,
  regionChoices,
  searchRegions,
} from '../src/features/design/adminRegions';

function memory(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: async (key: string) => values.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe('Q-36 place choices', () => {
  it('lists the 34 province-level units, cities first', () => {
    expect(regionChoices).toHaveLength(34);
    expect(new Set(regionChoices.map((r) => r.id)).size).toBe(34);
    expect(regionChoices.slice(0, 6).every((r) => r.kind === 'city')).toBe(true);
    expect(regionChoices.slice(6).every((r) => r.kind === 'province')).toBe(true);
    expect(regionChoice('da-nang')?.name).toBe('Đà Nẵng');
    expect(regionChoice('ba-ria-vung-tau')).toBeNull();
  });

  it('uses the same ids and names as the API', () => {
    // The backend owns the boundaries; the sheet only needs ids and names, which must match.
    const source = readFileSync(join(__dirname, '../../backend/src/modules/impact/regions.ts'), 'utf8');
    const backend = [...source.matchAll(/^\s+\['([a-z-]+)', '([^']+)', '(city|province)'/gm)].map(([, id, name, kind]) => ({ id, name, kind }));
    expect(backend).toHaveLength(34);
    const front = regionChoices.map(({ id, name, kind }) => ({ id, name, kind }));
    expect([...front].sort((a, b) => a.id.localeCompare(b.id))).toEqual([...backend].sort((a, b) => a.id.localeCompare(b.id)));
  });

  it('searches without accents and by former names', () => {
    expect(foldPlace('Đà  Nẵng')).toBe('da nang');
    expect(searchRegions('da nang').map((r) => r.id)).toEqual(['da-nang']);
    expect(searchRegions('vung tau').map((r) => r.id)).toEqual(['ho-chi-minh']);
    expect(searchRegions('Hội An').map((r) => r.id)).toEqual(['da-nang']);
    expect(searchRegions('nha trang').map((r) => r.id)).toEqual(['khanh-hoa']);
    expect(searchRegions('')).toHaveLength(34);
    expect(searchRegions('atlantis')).toEqual([]);
  });

  it('falls back to Da Nang for a missing or unknown saved value', () => {
    expect(cityOrDefault(null)).toBe(defaultCity);
    expect(cityOrDefault('atlantis')).toBe(defaultCity);
    expect(cityOrDefault(allVietnam)).toBe(allVietnam);
    expect(cityOrDefault('hue')).toBe('hue');
  });

  it('remembers the choice on the device', async () => {
    const storage = memory();
    const first = cityPreference(storage);
    expect(first.read()).toBe('da-nang');
    await expect(first.hydrate()).resolves.toBe('da-nang');
    await first.choose('khanh-hoa');
    expect(first.read()).toBe('khanh-hoa');

    const next = cityPreference(storage);
    let changes = 0;
    next.subscribe(() => changes++);
    await expect(next.hydrate()).resolves.toBe('khanh-hoa');
    expect(changes).toBe(1);
  });

  it('keeps a choice made while storage is still being read', async () => {
    const storage = memory({ 'bluecitizen.adminCity': 'hue' });
    const store = cityPreference(storage);
    const reading = store.hydrate();
    await store.choose(allVietnam);
    await expect(reading).resolves.toBe(allVietnam);
    expect(storage.values.get('bluecitizen.adminCity')).toBe(allVietnam);
  });

  it('resolves later hydrations with the place chosen after the first one', async () => {
    const store = cityPreference(memory());
    await expect(store.hydrate()).resolves.toBe('da-nang');
    await store.choose('ha-noi');
    await expect(store.hydrate()).resolves.toBe('ha-noi');
    await store.choose(allVietnam);
    await expect(store.hydrate()).resolves.toBe(allVietnam);
  });
});
