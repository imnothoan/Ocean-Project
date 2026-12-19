import { uiLocale } from '../../i18n/messages';
import type { EventRecap, ImpactMetric, OceanEvent } from '../../lib/services';
import type { SharedPin } from './mapResults';
import { levelFor, memberActivity } from './activity';
import type { ProjectData } from './useProjectData';

export const periods = ['6M', '1Y', '3Y'] as const;
export type TrendPeriod = (typeof periods)[number];

export function monthlyTrends(
  metrics: ImpactMetric[],
  pins: SharedPin[],
  period: TrendPeriod,
  now = new Date(),
) {
  const stride = period === '3Y' ? 3 : 1;
  const count = period === '6M' ? 6 : 12;
  const month = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const start = month - (month % stride) - (count - 1) * stride;
  const bins = Array.from({ length: count }, (_, i) => {
    const calendarMonth = start + i * stride;
    const date = new Date(Date.UTC(Math.floor(calendarMonth / 12), calendarMonth % 12, 1));
    const short =
      stride === 3
        ? 'Q' + (Math.floor(date.getUTCMonth() / 3) + 1)
        : date.toLocaleString(uiLocale(), { month: 'short', timeZone: 'UTC' });
    return { label: short, title: short + ' ' + date.getUTCFullYear(), reports: 0, kg: 0, weights: 0 };
  });
  const today = now.toISOString().slice(0, 10);
  function bucket(day: string) {
    if (day > today) return;
    const monthIndex = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
    return bins[Math.floor((monthIndex - start) / stride)];
  }
  for (const metric of metrics) {
    const bin = bucket(metric.metric_date);
    if (!bin) continue;
    bin.kg += Number(metric.total_kg);
    bin.weights++;
  }
  for (const pin of pins) {
    if (pin.category !== 'pollution') continue;
    const bin = bucket(pin.observed_on.slice(0, 10));
    if (bin) bin.reports++;
  }
  return bins;
}

/** The chart's top value: four equal round steps (1, 1.5, 2 … 8 × 10ⁿ) that reach `max`. */
export function axisTop(max: number) {
  if (!(max > 0)) return 4;
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * power).find((s) => s >= raw - 1e-9)!;
  return step * 4;
}

/** A short axis label that fits left of the chart: 0.5, 12, 357, 1,2k. */
export function axisLabel(value: number) {
  if (Math.abs(value) >= 1000) {
    return (value / 1000).toLocaleString(uiLocale(), { maximumFractionDigits: 1 }) + 'k';
  }
  return value.toLocaleString(uiLocale(), { maximumFractionDigits: Math.abs(value) >= 10 ? 0 : 1 });
}

/** Month labels under the chart: every 2nd (6 bins) or 3rd label, the last one, and none crowding it. */
export function monthTick(i: number, count: number) {
  const step = count <= 6 ? 2 : 3;
  return i === count - 1 || (i % step === 0 && i <= count - 1 - step);
}

/** A chart line through every period: a period with no reading is drawn at 0. */
export function continuousSeries(values: (number | null)[]) {
  return values.map((v) => v ?? 0);
}

export function latestMeasuredRecaps(recaps: EventRecap[], events: OceanEvent[], now = Date.now()) {
  const owners = new Map(
    events.filter((e) => Date.parse(e.event_date) <= now).map((e) => [e.id, e.owner_id]),
  );
  const latest = new Map<string, EventRecap>();
  for (const recap of recaps) {
    if (recap.total_kg == null || owners.get(recap.event_id) !== recap.author_id) continue;
    const previous = latest.get(recap.event_id);
    if (
      !previous ||
      recap.created_at > previous.created_at ||
      (recap.created_at === previous.created_at && recap.id > previous.id)
    )
      latest.set(recap.event_id, recap);
  }
  return [...latest.values()];
}
export function eventRecapReadings(recaps: EventRecap[], event?: OceanEvent) {
  const recorded = event
    ? recaps
        .filter((r) => r.event_id === event.id && r.author_id === event.owner_id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
    : [];
  const weighed = recorded.find((r) => r.total_kg != null);
  return {
    latest: recorded[0],
    weighed,
    participants: recorded.find((r) => r.participant_count != null)?.participant_count,
    area: recorded.find((r) => r.restored_area_m2 != null)?.restored_area_m2,
  };
}

export function regionalWeighIns(recaps: EventRecap[], events: OceanEvent[]) {
  const byId = new Map(events.map((event) => [event.id, event]));
  return latestMeasuredRecaps(recaps, events).map((recap) => {
    const event = byId.get(recap.event_id)!;
    return {
      location: event.location,
      metric_date: event.event_date.slice(0, 10),
      total_kg: Number(recap.total_kg),
      plastic_kg: 0,
      organic_kg: 0,
      other_kg: 0,
    };
  });
}

/** The chart uses the event date for weight and the award date for XP. A recorded zero is a reading. */
export function monthlyTotals(readings: { day: string; amount: number }[], year: number) {
  const totals = Array<number | null>(12).fill(null);
  for (const { day, amount } of readings) {
    const date = new Date(day);
    if (date.getUTCFullYear() !== year) continue;
    const month = date.getUTCMonth();
    totals[month] = (totals[month] ?? 0) + amount;
  }
  return totals;
}

export function inImpactPeriod(date: string, period: string, currentYear = new Date().getUTCFullYear()) {
  return (
    period === 'All time' || Number(date.slice(0, 4)) === currentYear - (period === 'Last year' ? 1 : 0)
  );
}

/** Groups place names that differ only by case, Unicode form or surrounding spaces. */
export function locationKey(label: string) {
  return label.trim().normalize('NFC').toLocaleLowerCase();
}

export const ecoPeriods = ['All time', 'This year', 'Last year'] as const;
export type EcoPeriod = (typeof ecoPeriods)[number];

type EcoData = Pick<
  ProjectData,
  'events' | 'recaps' | 'reports' | 'checkins' | 'myDonations' | 'earnings' | 'claims' | 'points'
>;

/** Lifetime points: the current balance plus what was already spent on rewards. */
export function ecoLevel(data: Pick<ProjectData, 'points' | 'claims'>) {
  const points = data.points + data.claims.reduce((sum, r) => sum + r.cost, 0);
  return { points, ...levelFor(points) };
}

/**
 * Member totals for the Eco-Impact Metrics screen: events the member checked in to, their own
 * reports and their own confirmed event donations. Only recorded values count; nothing is
 * estimated. `region` is a location label, or '' for every region.
 */
export function ecoImpactSummary(
  data: EcoData,
  userId: string | undefined,
  period: string,
  region: string,
  { now = new Date() }: { now?: Date } = {},
) {
  const year = now.getUTCFullYear();
  const when = (date: string) => inImpactPeriod(date, period, year);
  const where = (location: string) => !region || locationKey(location) === locationKey(region);
  const attended = new Set(data.checkins.map((r) => r.event_id));
  const mine = data.events.filter((e) => attended.has(e.id));
  const reports = userId ? data.reports.filter((r) => r.owner_id === userId) : [];

  const events = mine.filter((e) => when(e.event_date) && where(e.location));
  const eventIds = new Set(events.map((e) => e.id));
  const weighed = latestMeasuredRecaps(data.recaps, data.events, +now).filter((r) =>
    eventIds.has(r.event_id),
  );
  const areas = events
    .map((e) => eventRecapReadings(data.recaps, e).area)
    .filter((a): a is number => a != null);
  const shownReports = reports.filter((r) => when(r.created_at) && where(r.location));
  const donations = (userId ? data.myDonations ?? [] : []).filter(
    (d) => d.status === 'confirmed' && when(d.created_at) && where(d.event_location),
  );

  const regions = new Map<string, string>();
  for (const label of [...mine.map((e) => e.location), ...reports.map((r) => r.location)]) {
    const key = locationKey(label);
    if (key && !regions.has(key)) regions.set(key, label.trim());
  }

  return {
    kg: weighed.reduce((sum, r) => sum + Number(r.total_kg), 0),
    area: areas.reduce((sum, a) => sum + Number(a), 0),
    reports: {
      resolved: shownReports.filter((r) => r.status === 'resolved').length,
      total: shownReports.length,
    },
    donated: donations.reduce((sum, d) => sum + Number(d.amount_vnd), 0),
    regions: [...regions.values()].sort((a, b) => a.localeCompare(b)),
    recent: memberActivity(data, userId)
      .filter((a) => when(a.date))
      .slice(0, 2),
  };
}

export const weightText = (n: number) => n.toLocaleString(uiLocale(), { maximumFractionDigits: 2 });

export function wasteBreakdown(rows: ImpactMetric[]) {
  const totals = rows.reduce(
    (a, m) => ({
      total: a.total + Number(m.total_kg),
      plastic: a.plastic + Number(m.plastic_kg),
      organic: a.organic + Number(m.organic_kg),
      other: a.other + Number(m.other_kg),
    }),
    { total: 0, plastic: 0, organic: 0, other: 0 },
  );
  return {
    total: totals.total,
    categories: [
      { name: 'Plastics', kg: totals.plastic, color: '#706ee7' },
      { name: 'Organic', kg: totals.organic, color: '#ff928a' },
      { name: 'Other sorted material', kg: totals.other, color: '#ffae4c' },
      {
        name: 'Unclassified',
        kg: Math.max(0, totals.total - totals.plastic - totals.organic - totals.other),
        color: '#3cc2d6',
      },
    ],
  };
}
