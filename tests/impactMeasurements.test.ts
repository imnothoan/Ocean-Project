import { describe, expect, it } from 'vitest';
import {
  latestMeasuredRecaps,
  monthlyTrends,
  wasteBreakdown,
} from '../src/features/design/impactMeasurements';
import type { EventRecap, ImpactMetric, OceanEvent } from '../src/lib/supabase';
import type { SharedPin } from '../src/features/design/mapResults';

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
