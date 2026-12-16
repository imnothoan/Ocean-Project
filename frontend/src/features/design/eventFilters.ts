import type { OceanEvent } from '../../lib/services';
import { eventPhase } from './eventPhase';
import { matchesQuery } from './communityView';
import { distanceKm, eventCoordinates, parseReportCoordinates } from './reportLocation';
import type { Values } from './workflow';

export const eventFilterKeys = [
  'eventCategory',
  'eventPeriod',
  'eventDifficulty',
  'eventRadius',
  'eventSort',
] as const;
export const organizerFilterKeys = ['organizerStatus', 'organizerDate', 'organizerSort'] as const;
export const mapFilterKeys = [
  'mapCategories',
  'mapSeverity',
  'mapStatus',
  'mapDays',
  'mapRadius',
] as const;
export function upcomingEvents(events: OceanEvent[], filters: Values, now = new Date()) {
  const origin = parseReportCoordinates(filters.mapOrigin || '');
  const weekendEnd = new Date(now);
  weekendEnd.setDate(now.getDate() + ((7 - now.getDay()) % 7));
  weekendEnd.setHours(23, 59, 59, 999);
  const rows = events.flatMap((event) => {
    const date = new Date(event.event_date);
    if (event.ended_at || !(date >= now)) return [];
    if (!matchesQuery(filters.eventSearch || '', event.title, event.location, event.description))
      return [];
    if (
      filters.eventCategory &&
      filters.eventCategory !== 'All' &&
      event.category !== filters.eventCategory
    )
      return [];
    if (filters.eventDifficulty && event.difficulty !== filters.eventDifficulty) return [];
    if (filters.eventPeriod === 'Today' && date.toDateString() !== now.toDateString()) return [];
    if (filters.eventPeriod === 'Weekend' && (![0, 6].includes(date.getDay()) || date > weekendEnd))
      return [];
    if (
      filters.eventPeriod === 'This month' &&
      (date.getMonth() !== now.getMonth() || date.getFullYear() !== now.getFullYear())
    )
      return [];
    const point = origin && (filters.eventRadius || filters.eventSort === 'distance')
      ? eventCoordinates(event) : undefined;
    const distance = origin && point ? distanceKm(origin, point) : undefined;
    if (filters.eventRadius && (distance == null || distance > Number(filters.eventRadius))) return [];
    return [{ event, distance, time: date.getTime() }];
  });
  return rows
    .sort((a, b) => {
      const dateOrder = a.time - b.time;
      if (filters.eventSort !== 'distance') return dateOrder;
      return (a.distance ?? Infinity) - (b.distance ?? Infinity) || dateOrder;
    })
    .map((row) => row.event);
}

// The organizer's own events: search box, then Status / Date / Sort by from the filter sheet.
export function organizerEvents(
  events: OceanEvent[],
  filters: Values,
  approved: (eventId: string) => number,
  now = new Date(),
) {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const today = day(now);
  const weekStart = today - ((now.getDay() + 6) % 7) * 86400000;
  const rows = events.filter((event) => {
    if (!matchesQuery(filters.organizerSearch || '', event.title, event.location)) return false;
    if (filters.organizerStatus && eventPhase(event, now.getTime()) !== filters.organizerStatus) return false;
    const date = new Date(event.event_date);
    if (filters.organizerDate === 'today' && day(date) !== today) return false;
    if (filters.organizerDate === 'week' && (day(date) < weekStart || day(date) >= weekStart + 7 * 86400000))
      return false;
    if (
      filters.organizerDate === 'month' &&
      (date.getFullYear() !== now.getFullYear() || date.getMonth() !== now.getMonth())
    )
      return false;
    return true;
  });
  const time = (e: OceanEvent) => Date.parse(e.event_date);
  return rows.sort((a, b) =>
    filters.organizerSort === 'soonest'
      ? time(a) - time(b)
      : filters.organizerSort === 'volunteers'
        ? approved(b.id) - approved(a.id) || time(b) - time(a)
        : time(b) - time(a),
  );
}
