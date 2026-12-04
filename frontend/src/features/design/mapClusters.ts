import type { Place } from './mapViewTypes';
import type { Coordinates } from './reportLocation';

// Fitting coincident pins makes MapKit zoom to a few metres and a density circle fills the map.
export function neighborhoodRegion(points: Coordinates[]) {
  const first = points[0];
  if (!first) return undefined;
  const delta = 0.025;
  for (const point of points) {
    const longitude = Math.abs(point.longitude - first.longitude);
    if (
      Math.abs(point.latitude - first.latitude) > delta / 4 ||
      Math.min(longitude, 360 - longitude) > delta / 4
    )
      return undefined;
  }
  return { ...first, latitudeDelta: delta, longitudeDelta: delta };
}

export function clusterPlaces(places: Place[], longitudeDelta: number) {
  const cell = Math.max(
    0.00001,
    Math.min(30, 2 ** Math.floor(Math.log2(Math.max(longitudeDelta, 0.0001) / 8))),
  );
  const groups = new Map<string, Place[]>();
  for (const place of places) {
    const { latitude, longitude } = place.coordinate;
    const latStep = cell * Math.max(0.15, Math.cos((latitude * Math.PI) / 180));
    const key = Math.round(latitude / latStep) + '/' + Math.round(longitude / cell);
    const group = groups.get(key);
    if (group) group.push(place);
    else groups.set(key, [place]);
  }
  return [...groups].map(([key, members]) => ({
    key,
    members,
    coordinate: {
      latitude: members.reduce((s, p) => s + p.coordinate.latitude, 0) / members.length,
      longitude: members.reduce((s, p) => s + p.coordinate.longitude, 0) / members.length,
    },
  }));
}
