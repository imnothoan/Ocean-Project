import { describe, expect, it, vi } from 'vitest';
import type { MyDonation } from '../src/features/design/useProjectData';

vi.mock('react-native', () => ({ StyleSheet: { create: <T,>(s: T) => s }, Pressable: 'Pressable', Text: 'Text', View: 'View' }));
vi.mock('../src/features/design/DetailPage', () => ({ DetailPage: 'DetailPage' }));
vi.mock('../src/features/design/FundraiserKit', () => ({ statusColor: {} }));
vi.mock('../src/features/design/live', () => ({ styles: {}, useLiveData: () => ({}) }));

const { myDonationList } = await import('../src/features/design/MyDonations');

const row = (id: string, status: MyDonation['status'], amount_vnd: number, created_at: string): MyDonation => ({
  id, event_id: 'e-' + id, event_title: 'Event ' + id, event_location: 'Mỹ Khê', amount_vnd, status, transfer_code: 'OCPAAAAAA', created_at,
});
const rows = [
  row('a', 'confirmed', 200000, '2026-12-01T00:00:00Z'),
  row('b', 'pending', 50000, '2026-12-10T00:00:00Z'),
  row('c', 'rejected', 900000, '2026-12-05T00:00:00Z'),
  row('d', 'confirmed', 100000, '2026-12-12T00:00:00Z'),
];

describe('my donations list', () => {
  it('totals only confirmed donations and lists every donation newest first', () => {
    const all = myDonationList(rows, 'all');
    expect(all).toMatchObject({ total: 300000, count: 2 });
    expect(all.shown.map((r) => r.id)).toEqual(['d', 'b', 'c', 'a']);
  });
  it('filters by status without changing the header total', () => {
    expect(myDonationList(rows, 'confirmed').shown.map((r) => r.id)).toEqual(['d', 'a']);
    expect(myDonationList(rows, 'pending')).toMatchObject({ total: 300000, shown: [expect.objectContaining({ id: 'b' })] });
  });
});
