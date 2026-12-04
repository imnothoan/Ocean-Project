import type { OceanEvent } from '../../lib/supabase';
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
    const point = eventCoordinates(event);
    const distance = origin && point ? distanceKm(origin, point) : undefined;
    if (filters.eventRadius && (distance == null || distance > Number(filters.eventRadius))) return [];
    return [{ event, distance }];
  });
  return rows
    .sort((a, b) => {
      const dateOrder = Date.parse(a.event.event_date) - Date.parse(b.event.event_date);
      if (filters.eventSort !== 'distance') return dateOrder;
      return (a.distance ?? Infinity) - (b.distance ?? Infinity) || dateOrder;
    })
    .map((row) => row.event);
}
