import type { Place } from './mapViewTypes';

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
