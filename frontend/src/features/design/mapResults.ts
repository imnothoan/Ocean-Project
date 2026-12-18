import { uiLocale } from "../../i18n/messages";
import type { Place } from "./mapViewTypes";
import { observedDate } from "./observationDate";
import type { OceanEvent, OceanReport } from "../../lib/services";
import { matchesQuery } from "./communityView";
import {
  distanceKm,
  eventCoordinates,
  parseReportCoordinates,
  type Coordinates,
} from "./reportLocation";
import type { Values } from "./workflow";

export type MapItem = {
  id: string;
  kind: "report" | "event" | "observation";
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
  pinType?: "pollution" | "animal" | "recycle" | "event";
};
export function mapPin(item: MapItem): Pick<Place, "color" | "pin"> {
  const wildlife = item.pinType === "animal";
  if (item.kind === "observation")
    return { pin: wildlife ? "wildlife" : "observation", color: "#356C98" };
  if (item.kind === "event") return { pin: "event", color: "#FEC968" };
  if (item.status === "resolved") return { pin: "cleaned", color: "#178B72" };
  switch (item.severity) {
    case "Low":
      return { pin: wildlife ? "lowWildlife" : "low", color: "#FEC968" };
    case "Moderate":
      return {
        pin: wildlife ? "moderateWildlife" : "moderate",
        color: "#FD7B59",
      };
    case "High":
    case "Critical":
    case "Urgent":
      return { pin: wildlife ? "urgentWildlife" : "urgent", color: "#B53636" };
    default:
      return {
        pin: wildlife ? "reportedWildlife" : "reported",
        color: "#E15B5B",
      };
  }
}
export type SharedPin = {
  id: string;
  category: OceanReport["category"];
  status: OceanReport["status"];
  latitude: number;
  longitude: number;
  observed_on: string;
  severity: string | null;
  waste: string[] | null;
};
export type CoastalObservation = {
  id: string;
  kind: "sediment" | "wildlife";
  title: string;
  subtitle: string;
  observed_period: string;
  latitude: number;
  longitude: number;
  citation: string;
  source_url: string;
};
export function periodLabel(value: string) {
  if (value.length !== 7)
    return new Date(
      value.length === 10 ? value + "T12:00:00" : value,
    ).toLocaleDateString(uiLocale());
  return new Date(value + "-15T12:00:00").toLocaleDateString(uiLocale(), {
    year: "numeric",
    month: "long",
  });
}
export function visibleMapItems(
  data: {
    reports: OceanReport[];
    events: OceanEvent[];
    sharedPins: SharedPin[];
    observations: CoastalObservation[];
  },
  filters: Values,
  view: 'map' | 'list' = 'map',
) {
  return mapItems(
    data.reports,
    data.events,
    filters,
    Date.now(),
    data.sharedPins,
    data.observations,
    view,
  );
}
export const sharedTitle = (r: SharedPin) =>
  r.category === "animal"
    ? "Marine wildlife observation"
    : r.category === "recycle"
      ? "Recycling report"
      : "Coastal pollution report";
export function mapItems(
  reports: OceanReport[],
  events: OceanEvent[],
  v: Values,
  now = Date.now(),
  published: SharedPin[] = [],
  observations: CoastalObservation[] = [],
  view: 'map' | 'list' = 'map',
): MapItem[] {
  const here = parseReportCoordinates(v.mapOrigin || "");
  const categories = (v.mapCategories || "").split("|").filter(Boolean);
  const severity = (v.mapSeverity || "").split("|").filter(Boolean);
  // Status may hold several values joined with "|"; a single value still works.
  const statuses = (v.mapStatus || "").split("|").filter(Boolean);
  const reportRows: MapItem[] = reports.map((r) => ({
    id: r.id,
    kind: "report",
    pinType: r.category,
    title: r.title,
    location: r.location,
    date: observedDate(r.details, r.created_at),
    coordinate: parseReportCoordinates(r.location),
    category:
      r.category === "animal"
        ? "Marine wildlife"
        : r.details?.waste?.split("|").join(", ") ||
          (r.category === "recycle" ? "Recycling" : "Pollution"),
    status: r.status,
    severity: r.details?.severity || "",
    photo: r.report_evidence?.[0]?.storage_path,
  }));
  const eventRows: MapItem[] = events
    .filter((e) => !e.ended_at && Date.parse(e.event_date) >= now)
    .map((e) => ({
      id: e.id,
      kind: "event",
      pinType: "event",
      title: e.title,
      location: e.location,
      coordinate: eventCoordinates(e),
      date: e.event_date,
      category: e.category || "Cleanup",
      status: "planned",
      severity: "",
      photo: e.cover_path || undefined,
    }));
  const privateIds = new Set(reports.map((r) => r.id));
  const publicRows: MapItem[] = published
    .filter((r) => !privateIds.has(r.id))
    .map((r) => ({
      id: r.id,
      kind: "report",
      pinType: r.category,
      approximate: true,
      title: sharedTitle(r),
      location: "Approximate area",
      coordinate: { latitude: r.latitude, longitude: r.longitude },
      date: r.observed_on,
      category:
        r.category === "animal"
          ? "Marine wildlife"
          : r.waste?.join(", ") ||
            (r.category === "recycle" ? "Recycling" : "Pollution"),
      status: r.status,
      severity: r.severity || "",
    }));
  const sources: MapItem[] = observations.map((o) => ({
    id: o.id,
    kind: "observation",
    pinType: o.kind === "wildlife" ? "animal" : "pollution",
    title: o.title,
    category:
      o.kind === "wildlife" ? "Marine wildlife" : "Plastic · sediment study",
    date: o.observed_period,
    location:
      o.kind === "wildlife"
        ? "Đà Nẵng coast · approximate area"
        : "Đà Nẵng coast",
    coordinate: { latitude: o.latitude, longitude: o.longitude },
    status: "published observation",
    severity: "",
    approximate: o.kind === "wildlife",
  }));
  return [...reportRows, ...publicRows, ...eventRows, ...sources]
    .map((row) => {
      const point = row.coordinate;
      return {
        ...row,
        distance: here && point ? distanceKm(here, point) : undefined,
      };
    })
    .filter(
      (row) =>
        (!v.mapLayer || v.mapLayer === row.kind) &&
        matchesQuery(
          v.mapSearch || "",
          row.location,
          row.title,
          row.category,
          row.status,
          row.kind,
        ) &&
        (!v.mapDays ||
          Math.abs(now - Date.parse(row.date)) <=
            Number(v.mapDays) * 86400000) &&
        (!v.mapRadius ||
          (row.distance != null && row.distance <= Number(v.mapRadius))) &&
        (!statuses.length || statuses.includes(row.status)) &&
        (row.kind !== "report" ||
          statuses.length > 0 ||
          (view === 'list' && row.status === 'resolved') ||
          row.status === "submitted" ||
          row.status === "reviewing") &&
        (!categories.length ||
          categories.some((cat) =>
            cat === "Event"
              ? row.kind === "event"
              : matchesQuery(cat, row.category),
          )) &&
        (!severity.length ||
          severity.includes(row.severity) ||
          (["High", "Critical"].includes(row.severity) &&
            severity.includes("Urgent"))),
    )
    .sort((a, b) =>
      v.mapSort === "distance"
        ? (a.distance ?? Infinity) - (b.distance ?? Infinity)
        : Math.abs(Date.parse(a.date) - now) -
          Math.abs(Date.parse(b.date) - now),
    );
}
