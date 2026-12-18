// Admin dashboard (Q-36) figures, computed from rows the administrator can already read.
// Both the hosted (Supabase) and the local Postgres API fetch the rows and call buildAdminOverview.

import { inRegion, type Region } from './regions.js';

export const zone = 'Asia/Ho_Chi_Minh';
const urgentLevels = new Set(['High', 'Critical']);
const openStatuses = new Set(['submitted', 'reviewing']);

export type ReportRow = {
  id: string;
  title: string;
  category: string;
  location: string;
  status: string;
  details: Record<string, unknown> | null;
  created_at: string | Date;
};
/** Where an event is: its map point when set, otherwise its typed location. */
export type EventPlace = { location: string; latitude?: number | string | null; longitude?: number | string | null };
export type EventRow = EventPlace & { id: string; title: string; event_date: string | Date; ended_at: string | Date | null };
export type CountRow = { event_id: string; participants: number };
export type WasteRow = { metric_date: string; total_kg: number | string };
export type RecapRow = { created_at: string | Date; total_kg: number | string | null; event: (EventPlace & { title: string }) | null };
export type SignupRow = { event_id: string; event_title: string; registrations: number; last_registered_at: string | Date };
/** A recap with its event's date and place, for the waste figure of one place. */
export type WasteRecapRow = {
  event_id: string;
  total_kg: number | string | null;
  created_at: string | Date;
  event: (EventPlace & { event_date: string | Date; is_example: boolean }) | null;
};

export type Activity =
  | { kind: 'recap'; at: string; place: string; kg: number }
  | { kind: 'report'; at: string; place: string }
  | { kind: 'registrations'; at: string; title: string; count: number };

function iso(value: string | Date) {
  return new Date(value).toISOString();
}

/** Calendar day (YYYY-MM-DD) in Vietnam for an instant. */
export function dayKey(instant: Date | string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(typeof instant === 'string' ? new Date(instant) : instant);
}

/** The day key `days` calendar days before `key`. */
export function shiftDay(key: string, days: number) {
  const d = new Date(key + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/** "lat, lon" text from the report location picker, otherwise null. */
export function coordinates(location: string) {
  const m = location.match(/^\s*(-?\d{1,3}(?:\.\d{1,12})?)\s*,\s*(-?\d{1,3}(?:\.\d{1,12})?)\s*$/);
  if (!m) return null;
  const latitude = Number(m[1]);
  const longitude = Number(m[2]);
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}

/** Readable place: the picked place name, else the typed location unless it is raw coordinates. */
export function placeOf(report: Pick<ReportRow, 'location' | 'details'>) {
  const name = typeof report.details?.locationName === 'string' ? report.details.locationName.trim() : '';
  if (name) return name;
  return coordinates(report.location) ? '' : report.location.trim();
}

function eventPoint(e: EventPlace) {
  if (e.latitude === null || e.latitude === undefined || e.longitude === null || e.longitude === undefined) return null;
  const latitude = Number(e.latitude);
  const longitude = Number(e.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
}

/** In the unit: map point inside its box, else the picked or typed place names it. */
export function reportIn(region: Region, r: Pick<ReportRow, 'location' | 'details'>) {
  const name = typeof r.details?.locationName === 'string' ? r.details.locationName : '';
  return inRegion(region, coordinates(r.location), name, r.location);
}

export function eventIn(region: Region, e: EventPlace) {
  return inRegion(region, eventPoint(e), e.location);
}

/**
 * Waste for one place: total_kg of the recaps of events in it, by the event's UTC day, as
 * measured_waste_by_day dates them. Only the latest weighed recap of each event counts, and
 * only for events that have started and are not examples. Network weigh-ins
 * (impact_metrics) carry no place, so they only count for all of Vietnam.
 */
export function wasteFromRecaps(recaps: WasteRecapRow[], region: Region, now = new Date()): WasteRow[] {
  const latest = new Map<string, WasteRecapRow>();
  for (const r of recaps) {
    const e = r.event;
    if (!e || r.total_kg === null || e.is_example || new Date(e.event_date) > now || !eventIn(region, e)) continue;
    const kept = latest.get(r.event_id);
    if (!kept || iso(r.created_at) > iso(kept.created_at)) latest.set(r.event_id, r);
  }
  const days = new Map<string, number>();
  for (const r of latest.values()) {
    const day = iso(r.event!.event_date).slice(0, 10);
    days.set(day, (days.get(day) ?? 0) + (Number(r.total_kg) || 0));
  }
  return [...days].map(([metric_date, total_kg]) => ({ metric_date, total_kg }));
}

function severityOf(report: ReportRow) {
  const value = report.details?.severity;
  return typeof value === 'string' && ['Low', 'Moderate', 'High', 'Critical'].includes(value) ? value : null;
}

/** Daily report counts for the `length` days ending today, plus the total of the period before. */
function series(reports: ReportRow[], today: string, length: number) {
  const counts = new Map<string, number>();
  for (const r of reports) {
    const key = dayKey(r.created_at);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const days = Array.from({ length }, (_, i) => {
    const date = shiftDay(today, length - 1 - i);
    return { date, count: counts.get(date) ?? 0 };
  });
  let previous = 0;
  for (let i = length; i < length * 2; i++) previous += counts.get(shiftDay(today, i)) ?? 0;
  return { days, total: days.reduce((s, d) => s + d.count, 0), previous };
}

export function buildAdminOverview(
  input: {
    reports: ReportRow[];
    events: EventRow[];
    counts: CountRow[];
    waste: WasteRow[];
    recaps: RecapRow[];
    /** Each sign-up row may carry its event's place so it can be filtered by region. */
    signups: (SignupRow & { place?: EventPlace | null })[];
    /** One province-level unit, or null/undefined for all of Vietnam. */
    region?: Region | null;
    /** Needed with a region: the view's waste figures carry no place. */
    wasteRecaps?: WasteRecapRow[];
  },
  now = new Date(),
) {
  const today = dayKey(now);
  const yesterday = shiftDay(today, 1);
  const region = input.region ?? null;
  // Drivers differ (node-pg gives Date objects, PostgREST gives ISO text): normalise, newest first.
  const all = input.reports
    .filter((r) => !region || reportIn(region, r))
    .map((r) => ({ ...r, created_at: iso(r.created_at) }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const reports = all.filter((r) => r.status !== 'rejected');

  const urgent = reports
    .filter((r) => openStatuses.has(r.status) && urgentLevels.has(severityOf(r) ?? ''))
    .sort((a, b) =>
      (severityOf(a) === 'Critical' ? 0 : 1) - (severityOf(b) === 'Critical' ? 0 : 1) ||
      b.created_at.localeCompare(a.created_at));
  const pending = urgent.filter((r) => r.status === 'submitted').length;

  const active = input.events.filter((e) =>
    !e.ended_at && dayKey(iso(e.event_date)) >= today && (!region || eventIn(region, e)));
  const participants = new Map(input.counts.map((c) => [c.event_id, Number(c.participants) || 0]));

  // This month so far, against the same number of days at the start of last month.
  const monthStart = today.slice(0, 8) + '01';
  const dayOfMonth = Number(today.slice(8));
  const lastMonthStart = shiftDay(monthStart, 1).slice(0, 8) + '01';
  const lastMonthCut = lastMonthStart.slice(0, 8) + String(dayOfMonth).padStart(2, '0');
  let monthKg = 0;
  let previousKg = 0;
  const waste = region ? wasteFromRecaps(input.wasteRecaps ?? [], region, now) : input.waste;
  for (const w of waste) {
    const kg = Number(w.total_kg) || 0;
    if (w.metric_date >= monthStart && w.metric_date <= today) monthKg += kg;
    else if (w.metric_date >= lastMonthStart && w.metric_date < monthStart && w.metric_date <= lastMonthCut) previousKg += kg;
  }

  const pins = reports
    .flatMap((r) => {
      const point = coordinates(r.location);
      return point
        ? [{
            id: r.id,
            ...point,
            severity: severityOf(r),
            status: r.status,
            title: r.title,
            place: placeOf(r),
            category: r.category,
            created_at: r.created_at,
          }]
        : [];
    })
    .slice(0, 150);

  const activity: Activity[] = [
    ...input.recaps.filter((r) => !region || (r.event && eventIn(region, r.event))).map((r) => ({
      kind: 'recap' as const,
      at: iso(r.created_at),
      place: r.event?.location ?? '',
      kg: Number(r.total_kg) || 0,
    })),
    ...reports.slice(0, 10).map((r) => ({ kind: 'report' as const, at: r.created_at, place: placeOf(r) })),
    ...input.signups.filter((s) => !region || (s.place && eventIn(region, s.place))).map((s) => ({
      kind: 'registrations' as const,
      at: iso(s.last_registered_at),
      title: s.event_title,
      count: s.registrations,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 3);

  return {
    today,
    region: region && { id: region.id, name: region.name, center: region.center, bounds: region.bounds },
    reports: {
      today: reports.filter((r) => dayKey(r.created_at) === today).length,
      yesterday: reports.filter((r) => dayKey(r.created_at) === yesterday).length,
    },
    urgent: { open: urgent.length, pending },
    events: { active: active.length, volunteers: active.reduce((s, e) => s + (participants.get(e.id) ?? 0), 0) },
    waste: { monthKg: Math.round(monthKg * 10) / 10, previousKg: Math.round(previousKg * 10) / 10 },
    pins,
    queue: {
      pending,
      items: urgent.slice(0, 2).map((r) => ({
        id: r.id,
        code: 'RPT-' + r.id.replace(/-/g, '').slice(0, 4).toUpperCase(),
        title: r.title,
        place: placeOf(r),
        category: r.category,
        waste: typeof r.details?.waste === 'string' ? r.details.waste.split('|').filter(Boolean) : [],
        severity: severityOf(r)!,
        created_at: r.created_at,
      })),
    },
    trend: { week: series(reports, today, 7), month: series(reports, today, 30) },
    activity,
  };
}
export type AdminOverview = ReturnType<typeof buildAdminOverview>;
