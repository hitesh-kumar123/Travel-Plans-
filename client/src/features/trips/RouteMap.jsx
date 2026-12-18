import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { point } from "../../services/planner";

export default function RouteMap({ stops }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const map = L.map(ref.current, { scrollWheelZoom: false });
    const points = stops.map(point).filter(Boolean);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    })
      .on("tileerror", () => setFailed(true))
      .addTo(map);
    if (points.length > 1)
      L.polyline(points, {
        color: "#8b4513",
        weight: 3,
        dashArray: "5 7",
      }).addTo(map);
    stops.forEach((s, i) => {
      const coords = point(s);
      if (!coords) return;
      const label = document.createElement("strong");
      label.textContent = s.name;
      L.marker(coords, {
        title: s.name,
        alt: s.name,
        icon: L.divIcon({
          className: "stop-pin",
          html: String(i + 1),
          iconSize: [32, 32],
        }),
      })
        .bindPopup(label)
        .addTo(map);
    });
    map.fitBounds(points, { padding: [34, 34], maxZoom: 15 });
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [stops]);
  return (
    <div className="mt-3">
      <div
        ref={ref}
        className="isolate h-72 rounded-2xl"
        aria-label="Map of scheduled stops"
      />
      <p className="text-xs mt-2 text-on-surface-variant">
        {failed
          ? "Some map tiles could not load. Use Directions instead. "
          : ""}
        Pins are approximate. Dotted lines show visit order.{" "}
        {stops.filter((s) => !point(s)).length || "No"} stops without
        coordinates.
      </p>
    </div>
  );
}
