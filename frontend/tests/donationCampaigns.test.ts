import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ StyleSheet: { create: <T,>(s: T) => s }, Pressable: 'Pressable', Text: 'Text', View: 'View' }));
vi.mock('../src/features/design/DetailPage', () => ({ DetailPage: 'DetailPage' }));
vi.mock('../src/features/design/FundraiserKit', () => ({ f: {} }));
vi.mock('../src/features/design/live', () => ({ styles: {}, useLiveData: () => ({}) }));

const { daysLeft, openCampaign } = await import('../src/features/design/DonationCampaigns');

describe('donation campaign rows', () => {
  const now = Date.parse('2026-12-18T10:00:00Z');
  it('counts whole days until the event and stops once it starts or ends', () => {
    expect(daysLeft({ event_date: '2026-12-30T10:00:00Z', ended_at: null }, now)).toBe(12);
    expect(daysLeft({ event_date: '2026-12-18T20:00:00Z', ended_at: null }, now)).toBe(0);
    expect(daysLeft({ event_date: '2026-12-18T09:00:00Z', ended_at: null }, now)).toBeNull();
    expect(daysLeft({ event_date: '2026-12-30T10:00:00Z', ended_at: '2026-12-17T00:00:00Z' }, now)).toBeNull();
  });
  it('opens the event detail for the chosen campaign', () => {
    const c = { setValue: vi.fn(), go: vi.fn() };
    openCampaign(c, { event_id: 'e1' } as Parameters<typeof openCampaign>[1]);
    expect(c.setValue).toHaveBeenCalledWith('eventId', 'e1');
    expect(c.go).toHaveBeenCalledWith('258:735');
  });
});
