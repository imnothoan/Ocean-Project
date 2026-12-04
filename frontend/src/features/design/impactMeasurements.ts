import { uiLocale } from '../../i18n/messages';
import type { EventRecap, ImpactMetric, OceanEvent } from '../../lib/services';
import type { SharedPin } from './mapResults';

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
