import { coastlineAreas } from '../src/features/design/coastlineAreas';
import { describe, expect, it } from 'vitest';
import {
  eventRecapReadings,
  latestMeasuredRecaps,
  monthlyTrends,
  monthlyTotals,
  wasteBreakdown,
} from '../src/features/design/impactMeasurements';
import type { EventRecap, ImpactMetric, OceanEvent, OceanReport } from '../src/lib/services';
import type { CoastalObservation, SharedPin } from '../src/features/design/mapResults';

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
