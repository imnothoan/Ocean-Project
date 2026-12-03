import { afterEach, describe, expect, it } from 'vitest';
import { deviceLanguage, setMessageLanguage, tr, uiLocale } from '../src/i18n/messages';
import { languagePreferences } from '../src/i18n/preferences';
import vi from '../src/i18n/vi.json';
import en from '../src/i18n/en.json';

afterEach(() => setMessageLanguage('en'));

describe('phone language settings', () => {
  it('chooses the first supported device language and defaults to English', () => {
    expect(deviceLanguage(['fr-CA', 'vi-VN', 'en-US'])).toBe('vi');
    expect(deviceLanguage(['en_GB', 'vi'])).toBe('en');
    expect(deviceLanguage([])).toBe('en');
    expect(deviceLanguage(['fr'])).toBe('en');
  });

  it('retains all interpolation fields in both catalogs and preserves user text verbatim', () => {
    const fields = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const [key, translation] of [...Object.entries(vi), ...Object.entries(en)]) {
      expect(fields(translation)).toEqual(fields(key));
    }
    setMessageLanguage('vi');
    expect(tr('View profile of {name}', { name: 'Map {name} $&' })).toBe('Xem hồ sơ của Map {name} $&');
    expect(uiLocale()).toBe('vi-VN');
    setMessageLanguage('en');
    expect(tr('Chào mừng trở lại')).toBe('Welcome back');
    expect(tr('View profile of {name}', { name: 'Map' })).toBe('View profile of Map');
  });

  it('keeps a newer tap when storage finishes restoring, and saves taps in order', async () => {
    let restore!: (language: string) => void;
    const writes: string[] = [];
    const prefs = languagePreferences(
      {
        getItem: () =>
          new Promise((resolve) => {
            restore = resolve;
          }),
        setItem: async (_, choice) => {
          writes.push(choice);
        },
      },
      'en',
    );
    const ready = prefs.hydrate();
    void prefs.choose('en');
    const saved = prefs.choose('vi');
    restore('en');
    await Promise.all([ready, saved]);
    expect(writes).toEqual(['en', 'vi']);
    expect(prefs.read().language).toBe('vi');
    prefs.updateDevice('en');
    expect(prefs.read().language).toBe('vi');
    await prefs.choose('device');
    expect(prefs.read().language).toBe('en');
    prefs.updateDevice('vi');
    expect(prefs.read().language).toBe('vi');
  });

  it('restores an explicit choice and recovers after a failed save', async () => {
    let fail = true;
    const prefs = languagePreferences(
      {
        getItem: async () => 'vi',
        setItem: async () => {
          if (fail) throw new Error('Storage unavailable');
        },
      },
      'en',
    );
    await prefs.hydrate();
    expect(prefs.read().language).toBe('vi');
    await prefs.choose('en');
    expect(prefs.read()).toEqual({ language: 'en', preference: 'en', saveFailed: true });
    fail = false;
    await prefs.choose('en');
    expect(prefs.read().saveFailed).toBe(false);
  });
});
