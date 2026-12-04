export type Coordinates = { latitude: number; longitude: number };
export type ReportLocationProps = {
  location: string;
  onPick?: (point: Coordinates) => void;
  onLocate?: () => void;
};

export function parseReportCoordinates(location: string): Coordinates | undefined {
  const parts = location.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!parts) return;
  const latitude = Number(parts[1]);
  const longitude = Number(parts[2]);
  if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) return { latitude, longitude };
}

export function formatCoordinates(point: Coordinates) {
  return point.latitude.toFixed(5) + ', ' + point.longitude.toFixed(5);
}

export function eventCoordinates(event: {
  latitude?: number | null;
  longitude?: number | null;
  location: string;
}) {
  const { latitude, longitude } = event;
  if (
    latitude != null &&
    longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  )
    return { latitude, longitude };
  return parseReportCoordinates(event.location);
}

export function distanceKm(a: Coordinates, b: Coordinates) {
  const rad = Math.PI / 180;
  const lat = (b.latitude - a.latitude) * rad;
  const lon = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(lat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(lon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
