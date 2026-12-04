import { afterEach, describe, expect, it } from 'vitest';
import { deviceLanguage, setMessageLanguage, tr, trCount, uiLocale } from '../src/i18n/messages';
import { languagePreferences } from '../src/i18n/preferences';
import { notificationBody, reviewNote } from '../src/features/design/notificationCopy';
import { postBody, postTitle } from '../src/features/design/communityView';
import type { CommunityItem } from '../src/features/design/data';
import { reportCsv, reportHtml } from '../src/features/design/reportFileContent';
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

  it('reads English and Vietnamese counters for one item and other totals', () => {
    const days = (n: number) => trCount(n, '{count} day', '{count} days');
    const likes = (n: number) => trCount(n, '{count} like', '{count} likes');
    expect([0, 1, 2].map(days)).toEqual(['0 days', '1 day', '2 days']);
    expect([0, 1, 2].map(likes)).toEqual(['0 likes', '1 like', '2 likes']);
    setMessageLanguage('vi');
    expect([0, 1, 2].map(days)).toEqual(['0 ngày', '1 ngày', '2 ngày']);
    expect(likes(1)).toBe('1 lượt thích');
  });

  it('translates system notices and file headers while retaining the original record values', () => {
    setMessageLanguage('vi');
    expect(notificationBody({ title: 'Report update', body: 'Status: reviewing' })).toBe('Trạng thái: đang duyệt');
    expect(notificationBody({ title: 'Report update', body: 'Rejected · Unclear photo' })).toBe('Đã từ chối · Ảnh không rõ');
    expect(reviewNote('Map')).toBe('Map');
    expect(notificationBody({ title: 'Report update', body: 'Rejected · Map $&' })).toBe('Đã từ chối · Map $&');
    expect(notificationBody({ title: 'Volunteer application', body: 'Application approved' })).toBe('Trạng thái đơn · đã duyệt');
    expect(notificationBody({ title: 'Field notes', body: 'Status: reviewing' })).toBe('Status: reviewing');
    expect(reportCsv([['2026-01-01', 'Map', '1 kg']])).toContain('"Ngày","Hoạt động","Kết quả"');
    expect(reportHtml('Cam kết', [['', '<Map>', '10']])).toContain('&lt;Map&gt;');
    expect(reportHtml('Cam kết', [])).toContain('<th>Hoạt động</th>');
  });

  it('uses a published edition and keeps free text on member posts', () => {
    const item: CommunityItem = {
      post: { id: 'post', author_id: 'member', body: 'Map', topic: 'Map', created_at: '', location: '', mention: '' },
      profile: null, likes: 0, liked: false, comments: [],
    };
    setMessageLanguage('vi');
    expect([postTitle(item), postBody(item)]).toEqual(['Map', 'Map']);
    item.article = { image_key: 'coast', source_name: 'Source', source_url: '', title_vi: 'Bờ biển', body_vi: null };
    expect([postTitle(item), postBody(item)]).toEqual(['Bờ biển', 'Map']);
    setMessageLanguage('en');
    expect(postTitle(item)).toBe('Map');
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
