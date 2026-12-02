import type { ProjectData } from './useProjectData';
import { latestMeasuredRecaps } from './impactMeasurements';
import {
  eventCoordinates,
  formatCoordinates,
  parseReportCoordinates,
  type Coordinates,
} from './reportLocation';
import type { CoastalObservation } from './mapResults';

export type CoastlineArea = {
  location: string;
  coordinate?: Coordinates;
  references: CoastalObservation[];
  events: number;
  reports: number;
  measured: number;
  kg: number;
  quarters: number[];
  recapEvents: string[];
};

export function coastlineAreas(
  data: Pick<ProjectData, 'events' | 'recaps' | 'reports' | 'sharedPins' | 'observations'>,
  now = new Date(),
) {
  const areas = new Map<string, CoastlineArea>();
  function areaFor(label: string, point?: Coordinates) {
    const location = label.trim() || 'Unspecified location';
    const key = location.normalize('NFC').toLocaleLowerCase();
    let area = areas.get(key);
    if (!area) {
      area = {
        location,
        coordinate: point,
        references: [],
        events: 0,
        reports: 0,
        measured: 0,
        kg: 0,
        quarters: [0, 0, 0, 0],
        recapEvents: [],
      };
      areas.set(key, area);
    } else if (!area.coordinate && point) area.coordinate = point;
    return area;
  }
  // These reference sites document field sampling. They carry no cleanup weights or report counts.
  for (const observation of data.observations)
    if (observation.kind === 'sediment') {
      areaFor(observation.title, {
        latitude: observation.latitude,
        longitude: observation.longitude,
      }).references.push(observation);
    }
  const recaps = new Map(
    latestMeasuredRecaps(data.recaps, data.events, +now).map((r) => [r.event_id, r]),
  );
  for (const event of data.events) {
    const area = areaFor(event.location, eventCoordinates(event));
    area.events++;
    const recap = recaps.get(event.id);
    if (recap) {
      area.kg += Number(recap.total_kg);
      area.measured++;
      area.recapEvents.push(event.id);
    }
    const date = new Date(event.event_date);
    if ((recap || event.ended_at) && date <= now && date.getUTCFullYear() === now.getUTCFullYear()) {
      area.quarters[Math.floor(date.getUTCMonth() / 3)]++;
    }
  }
  const ownIds = new Set(data.reports.map((r) => r.id));
  for (const report of data.reports)
    areaFor(report.location, parseReportCoordinates(report.location)).reports++;
  for (const pin of data.sharedPins)
    if (!ownIds.has(pin.id)) areaFor(formatCoordinates(pin), pin).reports++;
  return [...areas.values()].sort((a, b) => a.location.localeCompare(b.location));
}
