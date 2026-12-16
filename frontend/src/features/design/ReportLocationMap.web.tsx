import { useEffect, useRef } from "react";
import L from "leaflet";
import "./ocean-map.css";

import {
  parseReportCoordinates,
  type ReportLocationProps,
} from "./reportLocation";

export default function ReportLocationMap({
  location,
  onPick,
}: ReportLocationProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const pick = useRef(onPick);

  pick.current = onPick;

  useEffect(() => {
    if (!container.current) return;

    const instance = L.map(container.current, {
      scrollWheelZoom: false,
      zoomControl: false,
    }).setView([16.06, 108.24], 13);

    map.current = instance;

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(instance);

    instance.on("click", (e: L.LeafletMouseEvent) => {
      pick.current?.({
        latitude: e.latlng.lat,
        longitude: e.latlng.lng,
      });
    });

    const observer = new ResizeObserver(() => {
      if (map.current === instance) instance.invalidateSize();
    });

    observer.observe(container.current);

    return () => {
      observer.disconnect();
      instance.remove();
      marker.current = null;
      map.current = null;
    };
  }, []);

  const editable = !!onPick;

  useEffect(() => {
    const point = parseReportCoordinates(location);

    marker.current?.remove();
    marker.current = null;

    if (!point || !map.current) return;

    const position: L.LatLngTuple = [point.latitude, point.longitude];

    marker.current = L.marker(position, {
      draggable: editable,
      icon: L.divIcon({
        className: "report-map-pin",
        html: "<span>●</span>",
        iconSize: [24, 30],
        iconAnchor: [12, 30],
      }),
    }).addTo(map.current);

    marker.current.on("dragend", () => {
      const p = marker.current?.getLatLng();
      if (p)
        pick.current?.({
          latitude: p.lat,
          longitude: p.lng,
        });
    });

    // Synchronizing the form is not a map gesture. A pending Leaflet zoom
    // callback can otherwise run after a quick move to the next step.
    map.current.setView(position, 15, { animate: false });
  }, [location, editable]);

  return <div ref={container} style={{ position: "absolute", inset: 0 }} />;
}
