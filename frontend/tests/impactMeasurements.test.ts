import { coastlineAreas } from '../src/features/design/coastlineAreas';
import { describe, expect, it } from 'vitest';
import {
  axisLabel,
  axisTop,
  continuousSeries,
  monthTick,
  ecoImpactSummary,
  ecoLevel,
  eventRecapReadings,
  latestMeasuredRecaps,
  monthlyTrends,
  monthlyTotals,
  wasteBreakdown,
} from '../src/features/design/impactMeasurements';
import type { EventRecap, ImpactMetric, OceanEvent, OceanReport } from '../src/lib/services';
import type { CoastalObservation, SharedPin } from '../src/features/design/mapResults';
import type { MyDonation } from '../src/features/design/useProjectData';

const day = (metric_date: string, total_kg: number): ImpactMetric => ({
  metric_date,
  total_kg,
  plastic_kg: 0,
  organic_kg: 0,
  other_kg: 0,
});
const now = new Date('2026-01-03T10:00:00Z');

describe('measured impact charts', () => {
  it('keeps missing weights distinct from an actual zero across a calendar-year boundary', () => {
    const bins = monthlyTrends(
      [day('2025-12-01', 0), day('2026-01-01', 5), day('2026-01-07', 99)],
      [],
      '6M',
      now,
    );
    expect(bins).toHaveLength(6);
    expect(bins[0]).toMatchObject({ title: 'Aug 2025', weights: 0 });
    expect(bins.slice(-2)).toMatchObject([
      { title: 'Dec 2025', kg: 0, weights: 1 },
      { title: 'Jan 2026', kg: 5, weights: 1 },
    ]);
  });
  it('plots attended cleanup readings by UTC month, preserving recorded zero and missing months', () => {
    const amounts = monthlyTotals([
      { day: '2025-12-31', amount: 200 },
      { day: '2026-01-03', amount: 0 },
      { day: '2026-03-01T01:00:00+07:00', amount: 1.25 },
      { day: '2026-02-12', amount: 4 },
    ], 2026);
    expect(amounts).toEqual([0, 5.25, ...Array(10).fill(null)]);
  });
  it('counts published pollution observations in the right quarter without counting wildlife', () => {
    const pins = [
      { observed_on: '2025-12-25', category: 'pollution' },
      { observed_on: '2026-01-02', category: 'animal' },
    ] as SharedPin[];
    expect(monthlyTrends([], pins, '3Y', now).slice(-2)).toMatchObject([
      { title: 'Q4 2025', reports: 1 },
      { title: 'Q1 2026', reports: 0 },
    ]);
  });
  it('preserves unsorted kilograms without classifying recyclables as plastic', () => {
    const row = { ...day('2025-12-01', 12), plastic_kg: 2, organic_kg: 1 };
    expect(wasteBreakdown([row]).categories.map((x) => x.kg)).toEqual([2, 1, 0, 9]);
  });
  it('uses only the latest measured organizer recap for each past event', () => {
    const past = { id: 'a', owner_id: 'o', event_date: '2025-10-01' } as OceanEvent;
    const recap = (id: string, author_id: string, total_kg: number | null) =>
      ({ id, event_id: 'a', author_id, total_kg, created_at: '2025-10-0' + id }) as EventRecap;
    const rows = [recap('1', 'o', 2), recap('2', 'o', 3), recap('3', 'x', 5), recap('4', 'o', null)];
    expect(latestMeasuredRecaps(rows, [past], +now).map((r) => r.total_kg)).toEqual([3]);
    expect(latestMeasuredRecaps(rows, [{ ...past, event_date: '2027-10-01' }], +now)).toEqual([]);
  });
});

it('keeps measured zeroes and earlier organizer readings after a text-only recap', () => {
  const event = { id: 'event', owner_id: 'organizer' } as OceanEvent;
  const row = { event_id: event.id, author_id: event.owner_id, created_at: '2026-08-11' };
  const recaps = [
    { ...row, id: '2', participant_count: 0, restored_area_m2: 12.5 },
    { ...row, id: '1', total_kg: 4, recyclable_kg: 1, participant_count: 5 },
    { ...row, id: '3', body: 'Follow-up note' },
    { ...row, id: '4', author_id: 'someone-else', participant_count: 30 },
  ] as EventRecap[];
  const result = eventRecapReadings(recaps, event);
  expect([result.latest?.id, result.weighed?.total_kg, result.participants, result.area]).toEqual(['3', 4, 0, 12.5]);
});

it('shows named shoreline research without crediting it as a community cleanup or exposing another report', () => {
  const site = {
    id: 'd1',
    kind: 'sediment',
    title: 'Mỹ Khê',
    latitude: 16,
    longitude: 108,
  } as CoastalObservation;
  const shared = { id: 'report1', category: 'pollution', latitude: 16, longitude: 108 } as SharedPin;
  const areas = coastlineAreas(
    {
      observations: [site],
      reports: [{ id: 'report1', location: 'Mỹ Khê' } as OceanReport],
      sharedPins: [shared],
      events: [
        { id: 'meeting', owner_id: 'o', location: 'Mỹ Khê', event_date: '2025-11-05' } as OceanEvent,
      ],
      recaps: [
        {
          id: 'r1',
          event_id: 'meeting',
          author_id: 'o',
          total_kg: 0,
          created_at: '2025-11-06',
        } as EventRecap,
      ],
    },
    new Date('2025-12-01'),
  );
  expect(areas).toHaveLength(1);
  expect(areas[0]).toMatchObject({
    location: 'Mỹ Khê',
    events: 1,
    reports: 1,
    measured: 1,
    kg: 0,
    quarters: [0, 0, 0, 1],
    references: [site],
  });
});

describe('member eco-impact metrics', () => {
  const today = new Date('2026-06-15T00:00:00Z');
  const event = (id: string, location: string, event_date: string) =>
    ({ id, owner_id: 'org', location, event_date }) as OceanEvent;
  const recap = (event_id: string, total_kg: number, restored_area_m2: number | null) =>
    ({ id: 'r-' + event_id, event_id, author_id: 'org', body: '', total_kg, restored_area_m2, created_at: '2026-06-01' }) as EventRecap;
  const report = (id: string, owner_id: string, location: string, status: OceanReport['status'], created_at: string) =>
    ({ id, owner_id, location, status, created_at, title: 'Report ' + id, category: 'pollution' }) as OceanReport;
  const donation = (event_id: string, event_location: string, amount_vnd: number, status: MyDonation['status'], created_at: string): MyDonation => ({
    id: event_id + amount_vnd,
    event_id,
    event_title: 'Event ' + event_id,
    event_location,
    amount_vnd,
    status,
    transfer_code: 'OCPAAAAAA',
    created_at,
  });
  const data = {
    points: 40,
    claims: [{ id: 'c1', cost: 60, claimed_at: '2026-03-01' }],
    events: [
      event('beach', 'Mỹ Khê', '2026-04-01'),
      event('old', ' mỹ khê ', '2025-05-01'),
      event('river', 'Hàn River', '2026-02-01'),
      event('skipped', 'Sơn Trà', '2026-03-01'),
    ],
    checkins: ['beach', 'old', 'river'].map((event_id) => ({ id: event_id, event_id, created_at: '' })),
    recaps: [recap('beach', 10, 200), recap('old', 2.5, 50), recap('river', 4, null), recap('skipped', 99, 999)],
    reports: [
      report('a', 'me', 'Mỹ Khê', 'resolved', '2026-01-10'),
      report('b', 'me', 'Hàn River', 'reviewing', '2026-02-10'),
      report('c', 'me', 'Hải Châu', 'resolved', '2025-07-10'),
      report('d', 'other', 'Mỹ Khê', 'resolved', '2026-01-10'),
    ],
    // Newest first, as the API returns them.
    myDonations: [
      donation('river', 'Hàn River', 300000, 'pending', '2026-05-20'),
      donation('skipped', 'Sơn Trà', 50000, 'confirmed', '2026-05-01'),
      donation('beach', 'Mỹ Khê', 200000, 'confirmed', '2026-04-02'),
      donation('old', 'Mỹ Khê', 100000, 'confirmed', '2025-05-02'),
      donation('beach', 'Mỹ Khê', 900000, 'rejected', '2026-04-03'),
    ],
    earnings: [
      { id: '1', kind: 'checkin' as const, source: 'beach', earned_at: '2026-04-01T09:00:00Z', xp: 20 },
      { id: '2', kind: 'report' as const, source: 'c', earned_at: '2025-07-11T09:00:00Z', xp: 30 },
    ],
  };
  const summary = (period: string, region = '') => ecoImpactSummary(data, 'me', period, region, { now: today });

  it('counts attended cleanups, own reports and only confirmed donations', () => {
    expect(summary('All time')).toMatchObject({
      kg: 16.5,
      area: 250,
      reports: { resolved: 2, total: 3 },
      donated: 350000,
      regions: ['Hải Châu', 'Hàn River', 'Mỹ Khê'],
    });
  });

  it('filters by calendar year', () => {
    expect(summary('This year')).toMatchObject({ kg: 14, area: 200, reports: { resolved: 1, total: 2 }, donated: 250000 });
    expect(summary('Last year')).toMatchObject({ kg: 2.5, area: 50, reports: { resolved: 1, total: 1 }, donated: 100000 });
  });

  it('matches a region whatever its case or spacing', () => {
    expect(summary('All time', 'MỸ KHÊ ')).toMatchObject({
      kg: 12.5,
      area: 250,
      reports: { resolved: 1, total: 1 },
      donated: 300000,
    });
  });

  it('lists the two latest activities in the period, rewards included', () => {
    expect(summary('All time').recent.map((a) => [a.kind, a.points])).toEqual([
      ['Event check-ins', 20],
      ['Rewards', -60],
    ]);
    expect(summary('Last year').recent.map((a) => a.title)).toEqual(['Report c']);
    expect(ecoImpactSummary(data, undefined, 'All time', '', { now: today })).toMatchObject({
      reports: { total: 0 },
      donated: 0,
      recent: [],
    });
  });

  it('treats donations that have not loaded yet as none', () => {
    expect(ecoImpactSummary({ ...data, myDonations: null }, 'me', 'All time', '', { now: today }).donated).toBe(0);
  });

  it('adds spent reward points back before choosing the level', () => {
    expect(ecoLevel(data)).toMatchObject({ points: 100, number: 2, name: 'Sprout', remaining: 400 });
    expect(ecoLevel({ points: 9000, claims: [] })).toMatchObject({ number: 6, fraction: 1, target: undefined });
  });
});

describe('trend line', () => {
  it('draws periods without a reading at 0 so the line has no gaps', () => {
    expect(continuousSeries([null, 4, null, null, 2.5, null])).toEqual([0, 4, 0, 0, 2.5, 0]);
    expect(continuousSeries([0, 1])).toEqual([0, 1]);
    expect(continuousSeries([])).toEqual([]);
  });
});

describe('trend chart axes', () => {
  it('rounds the top so every tick is a short round number', () => {
    expect(axisTop(714.9)).toBe(800);
    expect(axisTop(1191.6)).toBe(1200);
    expect(axisTop(3)).toBeCloseTo(3.2);
    expect(axisTop(0)).toBe(4);
    expect(axisTop(9)).toBe(10);
  });
  it('writes thousands compactly', () => {
    expect(axisLabel(1200)).toMatch(/^1[.,]2k$/);
    expect(axisLabel(357.45)).toBe('357');
    expect(axisLabel(2.5)).toMatch(/^2[.,]5$/);
  });
  it('never puts a month label right next to the last one', () => {
    const shown = (n: number) => Array.from({ length: n }, (_, i) => i).filter((i) => monthTick(i, n));
    expect(shown(12)).toEqual([0, 3, 6, 11]);
    expect(shown(6)).toEqual([0, 2, 5]);
  });
});
