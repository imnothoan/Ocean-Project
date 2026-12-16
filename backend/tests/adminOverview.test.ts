import { describe, expect, it } from 'vitest';
import {
  buildAdminOverview,
  coordinates,
  dayKey,
  eventIn,
  placeOf,
  reportIn,
  shiftDay,
  wasteFromRecaps,
  type ReportRow,
} from '../src/modules/impact/adminOverview.js';
import { findRegion } from '../src/modules/impact/regions.js';

// 2026-12-17 10:00 in Vietnam (UTC+7).
const now = new Date('2026-12-17T03:00:00Z');
const report = (id: string, created_at: string, extra: Partial<ReportRow> = {}): ReportRow => ({
  id,
  title: 'Report ' + id,
  category: 'pollution',
  location: 'Hai Chau',
  status: 'submitted',
  details: {},
  created_at,
  ...extra,
});
const empty = { reports: [], events: [], counts: [], waste: [], recaps: [], signups: [] };

describe('admin overview figures', () => {
  it('counts days in Vietnam time, not UTC', () => {
    expect(dayKey('2026-12-16T17:30:00Z')).toBe('2026-12-17');
    expect(dayKey('2026-12-16T16:59:00Z')).toBe('2026-12-16');
    expect(shiftDay('2026-03-01', 1)).toBe('2026-02-28');
  });

  it('reads coordinates and readable places', () => {
    expect(coordinates('16.06, 108.24')).toEqual({ latitude: 16.06, longitude: 108.24 });
    expect(coordinates('Son Tra')).toBeNull();
    expect(coordinates('95, 10')).toBeNull();
    expect(placeOf({ location: '16.06,108.24', details: { locationName: 'My Khe Beach' } })).toBe('My Khe Beach');
    expect(placeOf({ location: '16.06,108.24', details: {} })).toBe('');
    expect(placeOf({ location: 'Han River', details: null })).toBe('Han River');
  });

  it('builds cards, queue, trend and activity', () => {
    const data = buildAdminOverview(
      {
        ...empty,
        reports: [
          report('aaaa1111-0000-0000-0000-000000000000', '2026-12-17T01:00:00Z', { details: { severity: 'High' } }),
          report('bbbb2222-0000-0000-0000-000000000000', '2026-12-16T18:00:00Z', {
            details: { severity: 'Critical', locationName: 'My Khe Beach', waste: 'Plastic|Glass' },
            status: 'reviewing',
            location: '16.06, 108.24',
          }),
          report('cccc3333-0000-0000-0000-000000000000', '2026-12-16T02:00:00Z', { details: { severity: 'Low' } }),
          report('dddd4444-0000-0000-0000-000000000000', '2026-12-16T03:00:00Z', { status: 'rejected' }),
        ],
        events: [
          { id: 'e1', title: 'Beach day', location: 'My Khe', event_date: '2026-12-20T00:00:00Z', ended_at: null },
          { id: 'e2', title: 'Done', location: 'Son Tra', event_date: '2026-12-20T00:00:00Z', ended_at: '2026-12-16T00:00:00Z' },
          { id: 'e3', title: 'Past', location: 'Son Tra', event_date: '2026-12-01T00:00:00Z', ended_at: null },
        ],
        counts: [{ event_id: 'e1', participants: 12 }, { event_id: 'e3', participants: 99 }],
        waste: [
          { metric_date: '2026-12-02', total_kg: '10.5' },
          { metric_date: '2026-11-10', total_kg: 4 },
          { metric_date: '2026-11-20', total_kg: 100 },
        ],
        recaps: [{ created_at: '2026-12-15T00:00:00Z', total_kg: 156, event: { title: 'Cleanup', location: 'My Khe Beach' } }],
        signups: [{ event_id: 'e1', event_title: 'Beach day', registrations: 42, last_registered_at: '2026-12-17T02:00:00Z' }],
      },
      now,
    );
    expect(data.reports).toEqual({ today: 2, yesterday: 1 });
    expect(data.urgent).toEqual({ open: 2, pending: 1 });
    expect(data.events).toEqual({ active: 1, volunteers: 12 });
    // Only 1–17 November counts against 1–17 December.
    expect(data.waste).toEqual({ monthKg: 10.5, previousKg: 4 });
    expect(data.queue.pending).toBe(1);
    expect(data.queue.items.map((i) => i.code)).toEqual(['RPT-BBBB', 'RPT-AAAA']);
    expect(data.queue.items[0]).toMatchObject({ place: 'My Khe Beach', waste: ['Plastic', 'Glass'], severity: 'Critical' });
    expect(data.pins).toEqual([
      expect.objectContaining({ latitude: 16.06, longitude: 108.24, severity: 'Critical', place: 'My Khe Beach' }),
    ]);
    expect(data.trend.week.days).toHaveLength(7);
    expect(data.trend.week.days.at(-1)).toEqual({ date: '2026-12-17', count: 2 });
    expect(data.trend.week.total).toBe(3);
    expect(data.trend.month.days).toHaveLength(30);
    expect(data.activity.map((a) => a.kind)).toEqual(['registrations', 'report', 'report']);
  });

  it('leaves empty figures at zero', () => {
    const data = buildAdminOverview(empty, now);
    expect(data.reports).toEqual({ today: 0, yesterday: 0 });
    expect(data.queue.items).toEqual([]);
    expect(data.trend.week.previous).toBe(0);
    expect(data.activity).toEqual([]);
    expect(data.region).toBeNull();
  });

  it('filters every figure to one region', () => {
    const daNang = findRegion('da-nang')!;
    const real = { is_example: false };
    const input = {
      ...empty,
      reports: [
        // Da Nang by map point, by picked name, and by a former province's name.
        report('a1000000-0000-0000-0000-000000000000', '2026-12-17T01:00:00Z', { location: '16.06, 108.24', details: { severity: 'Critical' } }),
        report('a2000000-0000-0000-0000-000000000000', '2026-12-17T01:10:00Z', { location: 'Bai bien', details: { locationName: 'Hội An' } }),
        report('a3000000-0000-0000-0000-000000000000', '2026-12-16T02:00:00Z', { location: 'Tam Ky, Quang Nam' }),
        // Elsewhere: Nha Trang, and a typed place that names no unit (left out).
        report('b1000000-0000-0000-0000-000000000000', '2026-12-17T01:20:00Z', { location: '12.238, 109.196', details: { severity: 'High' } }),
        report('b2000000-0000-0000-0000-000000000000', '2026-12-17T01:30:00Z', { location: 'Near the old pier' }),
        report('b3000000-0000-0000-0000-000000000000', '2026-12-17T01:40:00Z', { location: 'Somewhere', status: 'rejected' }),
      ],
      events: [
        { id: 'e1', title: 'My Khe', location: 'Beach', latitude: 16.06, longitude: 108.25, event_date: '2026-12-20T00:00:00Z', ended_at: null },
        { id: 'e2', title: 'Nha Trang', location: 'Nha Trang', latitude: null, longitude: null, event_date: '2026-12-20T00:00:00Z', ended_at: null },
        { id: 'e3', title: 'Mystery', location: 'TBA', latitude: null, longitude: null, event_date: '2026-12-20T00:00:00Z', ended_at: null },
      ],
      counts: [{ event_id: 'e1', participants: 5 }, { event_id: 'e2', participants: 50 }],
      // The national view: ignored once a region is chosen.
      waste: [{ metric_date: '2026-12-02', total_kg: 999 }],
      wasteRecaps: [
        // Two recaps for one Da Nang event: only the latest counts, dated by the event.
        { event_id: 'd1', total_kg: 50, created_at: '2026-12-03T00:00:00Z', event: { ...real, event_date: '2026-12-02T01:00:00Z', location: 'Son Tra' } },
        { event_id: 'd1', total_kg: 60, created_at: '2026-12-04T00:00:00Z', event: { ...real, event_date: '2026-12-02T01:00:00Z', location: 'Son Tra' } },
        { event_id: 'd2', total_kg: 40, created_at: '2026-11-02T00:00:00Z', event: { ...real, event_date: '2026-11-01T01:00:00Z', location: 'x', latitude: 15.88, longitude: 108.33 } },
        // Not counted: an example, not started yet, elsewhere.
        { event_id: 'd4', total_kg: 7, created_at: '2026-12-05T00:00:00Z', event: { is_example: true, event_date: '2026-12-05T01:00:00Z', location: 'Da Nang' } },
        { event_id: 'd5', total_kg: 7, created_at: '2026-12-05T00:00:00Z', event: { ...real, event_date: '2026-12-30T01:00:00Z', location: 'Da Nang' } },
        { event_id: 'd6', total_kg: 7, created_at: '2026-12-05T00:00:00Z', event: { ...real, event_date: '2026-12-05T01:00:00Z', location: 'Nha Trang' } },
      ],
      recaps: [
        { created_at: '2026-12-17T02:30:00Z', total_kg: 9, event: { title: 'Far', location: 'Nha Trang' } },
        { created_at: '2026-12-16T05:00:00Z', total_kg: 12, event: { title: 'Near', location: 'Son Tra' } },
      ],
      signups: [
        { event_id: 'e2', event_title: 'Nha Trang', registrations: 3, last_registered_at: '2026-12-17T02:50:00Z', place: { location: 'Nha Trang' } },
        { event_id: 'e1', event_title: 'My Khe', registrations: 2, last_registered_at: '2026-12-14T00:00:00Z', place: { location: '', latitude: 16.06, longitude: 108.25 } },
        { event_id: 'e9', event_title: 'Unknown place', registrations: 1, last_registered_at: '2026-12-17T02:55:00Z' },
      ],
    };
    const data = buildAdminOverview({ ...input, region: daNang }, now);
    expect(data.region).toEqual({ id: 'da-nang', name: 'Đà Nẵng', center: daNang.center, bounds: daNang.bounds });
    expect(data.reports).toEqual({ today: 2, yesterday: 1 });
    expect(data.urgent).toEqual({ open: 1, pending: 1 });
    expect(data.queue.items.map((i) => i.code)).toEqual(['RPT-A100']);
    expect(data.pins.map((p) => p.id)).toEqual(['a1000000-0000-0000-0000-000000000000']);
    expect(data.events).toEqual({ active: 1, volunteers: 5 });
    expect(data.waste).toEqual({ monthKg: 60, previousKg: 40 });
    expect(data.trend.week.total).toBe(3);
    expect(data.activity.map((a) => a.kind)).toEqual(['report', 'report', 'recap']);
    expect(data.activity.at(-1)).toMatchObject({ kind: 'recap', kg: 12 });

    const country = buildAdminOverview(input, now);
    expect(country.reports.today).toBe(4);
    expect(country.events.active).toBe(3);
    expect(country.waste.monthKg).toBe(999);
    expect(country.activity[0]).toMatchObject({ kind: 'registrations', title: 'Unknown place' });
  });

  it('sums the latest weighed recap of each event by its UTC day', () => {
    const daNang = findRegion('da-nang')!;
    const recap = (total_kg: number | null, created_at: string) => ({
      event_id: 'ev', total_kg, created_at,
      event: { event_date: '2026-12-01T20:00:00Z', is_example: false, location: 'Da Nang' },
    });
    expect(wasteFromRecaps([recap(30, '2026-12-02T00:00:00Z'), recap(null, '2026-12-03T00:00:00Z')], daNang, now))
      .toEqual([{ metric_date: '2026-12-01', total_kg: 30 }]);
  });

  it('places reports and events by map point, else by name', () => {
    const hcm = findRegion('ho-chi-minh')!;
    expect(reportIn(hcm, { location: '10.346, 107.084', details: null })).toBe(true);
    expect(reportIn(findRegion('quang-ninh')!, { location: 'Ha Long', details: { locationName: '' } })).toBe(true);
    expect(eventIn(findRegion('khanh-hoa')!, { location: 'Đà Nẵng', latitude: '12.238', longitude: '109.196' })).toBe(true);
    expect(eventIn(hcm, { location: 'TBA', latitude: null, longitude: null })).toBe(false);
  });
});
