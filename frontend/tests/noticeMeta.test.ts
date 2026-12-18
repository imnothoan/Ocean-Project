import { afterEach, describe, expect, it, vi } from 'vitest';
import { setMessageLanguage } from '../src/i18n/messages';
import type { OceanNotification } from '../src/lib/services';
import { noticeBadge, noticeTime } from '../src/features/design/noticeMeta';

const base: OceanNotification = {
  id: 'n1',
  user_id: 'u1',
  title: 'Beach cleanup Sunday',
  body: 'Join us at 7am.',
  report_id: null,
  read_at: null,
  created_at: '2026-12-18T10:00:00Z',
  kind: 'announcement',
  priority: 'normal',
  pinned: false,
};

afterEach(() => {
  vi.useRealTimers();
  setMessageLanguage('en');
});

describe('notification card badge', () => {
  it('shows PINNED for a pinned notice, even when it is also important', () => {
    expect(noticeBadge({ ...base, pinned: true })).toBe('PINNED');
    expect(noticeBadge({ ...base, pinned: true, priority: 'important' })).toBe('PINNED');
  });

  it('shows IMPORTANT for report decisions and important notices', () => {
    expect(noticeBadge({ ...base, kind: 'report', report_id: 'r1' })).toBe('IMPORTANT');
    expect(noticeBadge({ ...base, priority: 'important' })).toBe('IMPORTANT');
  });

  it('shows no badge for a plain announcement', () => {
    expect(noticeBadge(base)).toBeNull();
  });
});

describe('notification card time', () => {
  it('uses relative times in English and Vietnamese', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T12:00:00Z'));
    expect(noticeTime('2026-12-18T11:59:30Z')).toBe('Just now');
    expect(noticeTime('2026-12-18T11:55:00Z')).toBe('5 mins ago');
    expect(noticeTime('2026-12-18T10:00:00Z')).toBe('2 hours ago');
    expect(noticeTime('2026-12-17T11:00:00Z')).toBe('Yesterday');
    setMessageLanguage('vi');
    expect(noticeTime('2026-12-18T11:59:30Z')).not.toBe('Just now');
  });
});
