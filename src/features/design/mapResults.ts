import type { OceanEvent, OceanReport } from '../../lib/supabase';
import { matchesQuery } from './communityView';
import { distanceKm, eventCoordinates, parseReportCoordinates, type Coordinates } from './reportLocation';
import type { Values } from './workflow';

export type MapItem = {
  id: string;
  kind: 'report' | 'event';
  title: string;
  location: string;
  date: string;
  category: string;
  status: string;
  severity: string;
  photo?: string;
  distance?: number;
  coordinate?: Coordinates;
  approximate?: boolean;
  pinType?: 'pollution' | 'animal' | 'recycle' | 'event';
};
export type SharedPin = {
  id: string;
  category: OceanReport['category'];
  status: OceanReport['status'];
  latitude: number;
  longitude: number;
  observed_on: string;
  severity: string | null;
  waste: string[] | null;
};
export const sharedTitle = (r: SharedPin) =>
  r.category === 'animal'
    ? 'Marine wildlife observation'
    : r.category === 'recycle'
      ? 'Recycling report'
      : 'Coastal pollution report';
export function mapItems(
  reports: OceanReport[],
  events: OceanEvent[],
  v: Values,
  now = Date.now(),
  published: SharedPin[] = [],
): MapItem[] {
  const here = parseReportCoordinates(v.mapOrigin || '');
  const categories = (v.mapCategories || '').split('|').filter(Boolean);
  const severity = (v.mapSeverity || '').split('|').filter(Boolean);
  const reportRows: MapItem[] = reports.map((r) => ({
    id: r.id,
    kind: 'report',
    pinType: r.category,
    title: r.title,
    location: r.location,
    date: r.created_at,
    coordinate: parseReportCoordinates(r.location),
    category:
      r.category === 'animal'
        ? 'Marine wildlife'
        : r.details?.waste?.split('|').join(', ') ||
          (r.category === 'recycle' ? 'Recycling' : 'Pollution'),
    status: r.status,
    severity: r.details?.severity || '',
    photo: r.report_evidence?.[0]?.storage_path,
  }));
  const eventRows: MapItem[] = events
    .filter((e) => !e.ended_at && Date.parse(e.event_date) >= now)
    .map((e) => ({
      id: e.id,
      kind: 'event',
      pinType: 'event',
      title: e.title,
      location: e.location,
      coordinate: eventCoordinates(e),
      date: e.event_date,
      category: e.category || 'Cleanup',
      status: 'planned',
      severity: '',
      photo: e.cover_path || undefined,
    }));
  const privateIds = new Set(reports.map((r) => r.id));
  const publicRows: MapItem[] = published
    .filter((r) => !privateIds.has(r.id))
    .map((r) => ({
      id: r.id,
      kind: 'report',
      pinType: r.category,
      approximate: true,
      title: sharedTitle(r),
      location: 'Approximate area',
      coordinate: { latitude: r.latitude, longitude: r.longitude },
      date: r.observed_on,
      category:
        r.category === 'animal'
          ? 'Marine wildlife'
          : r.waste?.join(', ') || (r.category === 'recycle' ? 'Recycling' : 'Pollution'),
      status: r.status,
      severity: r.severity || '',
    }));
  return [...reportRows, ...publicRows, ...eventRows]
    .map((row) => {
      const point = row.coordinate;
      return { ...row, distance: here && point ? distanceKm(here, point) : undefined };
    })
    .filter(
      (row) =>
        (!v.mapLayer || v.mapLayer === row.kind) &&
        matchesQuery(v.mapSearch || '', row.location, row.title, row.category, row.status, row.kind) &&
        (!v.mapDays || Math.abs(now - Date.parse(row.date)) <= Number(v.mapDays) * 86400000) &&
        (!v.mapRadius || (row.distance != null && row.distance <= Number(v.mapRadius))) &&
        (!v.mapStatus || row.status === v.mapStatus) &&
        (!categories.length ||
          categories.some((cat) =>
            cat === 'Event' ? row.kind === 'event' : matchesQuery(cat, row.category),
          )) &&
        (!severity.length ||
          severity.includes(row.severity) ||
          (['High', 'Critical'].includes(row.severity) && severity.includes('Urgent'))),
    )
    .sort((a, b) =>
      v.mapSort === 'distance'
        ? (a.distance ?? Infinity) - (b.distance ?? Infinity)
        : Math.abs(Date.parse(a.date) - now) - Math.abs(Date.parse(b.date) - now),
    );
}
