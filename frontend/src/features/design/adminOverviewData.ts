// Shape of GET /api/impact/admin-overview (backend/src/modules/impact/adminOverview.ts).
export type AdminSeverity = 'Low' | 'Moderate' | 'High' | 'Critical';
export type AdminTrend = { days: { date: string; count: number }[]; total: number; previous: number };
export type AdminActivity =
  | { kind: 'recap'; at: string; place: string; kg: number }
  | { kind: 'report'; at: string; place: string }
  | { kind: 'registrations'; at: string; title: string; count: number };

export type LatLon = [number, number];
export type MapBounds = [LatLon, LatLon];
export type AdminPin = {
  id: string;
  latitude: number;
  longitude: number;
  severity: AdminSeverity | null;
  status: string;
  title: string;
  place: string;
  category: string;
  created_at: string;
};

export type AdminOverviewData = {
  today: string;
  /** The province-level unit the figures cover; null for all of Vietnam. */
  region: { id: string; name: string; center: LatLon; bounds: MapBounds } | null;
  reports: { today: number; yesterday: number };
  urgent: { open: number; pending: number };
  events: { active: number; volunteers: number };
  waste: { monthKg: number; previousKg: number };
  pins: AdminPin[];
  queue: {
    pending: number;
    items: {
      id: string;
      code: string;
      title: string;
      place: string;
      category: string;
      waste: string[];
      severity: AdminSeverity;
      created_at: string;
    }[];
  };
  trend: { week: AdminTrend; month: AdminTrend };
  activity: AdminActivity[];
};

/** Percent change against a previous value; null when there is nothing to compare with. */
export function percentChange(current: number, previous: number) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** Up to four round y-axis ticks (e.g. 100–400) that cover the largest value. */
export function axisTicks(max: number) {
  const top = Math.max(4, max);
  const raw = top / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw)!;
  return [1, 2, 3, 4].map((i) => Math.round(i * step * 100) / 100);
}
