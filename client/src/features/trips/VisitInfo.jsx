import { useState, useEffect } from "react";
import { visitHours, nextSlot } from "../../services/visitHours";
import { minutes, point } from "../../services/planner";
import apiClient, { getErrorMessage } from "../../services/api/client";
import { useAuth } from "../../context/AuthContext";
import { Car } from "lucide-react";
import Modal from "../../components/Modal";
import { roadLink } from "../../services/travelLinks";

let request;
function useLiveServices() {
  const { isAuthenticated } = useAuth();
  const [enabled, setEnabled] = useState({});
  useEffect(() => {
    if (!isAuthenticated || !navigator.onLine) return;
    request ??= apiClient
      .get("/live/")
      .then((res) => res.data)
      .catch(() => {
        request = null;
        return {};
      });
    request.then(setEnabled);
  }, [isAuthenticated]);
  return isAuthenticated ? enabled : {};
}
export default function VisitInfo({ place }) {
  const hours = visitHours(place);
  const query = [place.name, place.location || place.city, "India"]
    .filter(Boolean)
    .join(", ");
  const osm =
    "https://www.openstreetmap.org/search?query=" + encodeURIComponent(query);
  const url =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(query);
  const time = minutes(place.time);
  const outside =
    hours &&
    time != null &&
    nextSlot(place, time, Number(place.duration) || 1) !== time;
  return (
    <div className="space-y-1 text-xs leading-relaxed text-on-surface-variant">
      {hours && (
        <p>
          Listed hours · {hours.label}{" "}
          {hours.closed && " · Closed " + hours.closed}{" "}
          <a
            className="underline"
            target="_blank"
            rel="noopener noreferrer"
            href={hours.source}
          >
            Source ↗
          </a>
        </p>
      )}
      {outside && (
        <p className="text-error font-semibold">
          This visit falls outside the listed hours.
        </p>
      )}
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        <a
          className="text-primary underline underline-offset-2"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Check hours on Maps ↗
        </a>
        {!hours && (
          <a
            className="text-primary underline underline-offset-2"
            href={osm}
            target="_blank"
            rel="noopener noreferrer"
          >
            OpenStreetMap ↗
          </a>
        )}
        {hours?.tickets && (
          <a
            className="text-primary underline underline-offset-2"
            href={hours.tickets}
            target="_blank"
            rel="noopener noreferrer"
          >
            Official tickets ↗
          </a>
        )}
      </div>
    </div>
  );
}

export function Traffic({ stops }) {
  const live = useLiveServices();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const coords = stops.map(point).filter(Boolean);
  if (!coords.length) return null;
  const ids = stops.map((s) => s.placeId);
  const canRequest =
    live.traffic &&
    ids.length > 1 &&
    ids.length <= 10 &&
    ids.every((id) => /^[a-f0-9]{24}$/.test(id));
  const road = roadLink(stops);
  const center = coords[0].join(",");
  const href =
    "https://www.google.com/maps/@?api=1&map_action=map&layer=traffic&zoom=13&center=" +
    encodeURIComponent(center);
  async function load() {
    setLoading(true);
    setError("");
    try {
      setData((await apiClient.post("/live/traffic", { ids })).data);
    } catch (err) {
      setError(getErrorMessage(err, "No traffic data."));
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <a
        className="min-h-11 inline-flex items-center gap-1"
        target="_blank"
        rel="noopener noreferrer"
        href={href}
      >
        <Car size={16} />
        Maps traffic ↗
      </a>
      {road && (
        <a
          href={road}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center min-h-11"
        >
          OSRM route ↗
        </a>
      )}
      {canRequest && (
        <button
          type="button"
          disabled={loading}
          onClick={load}
          className="min-h-11"
        >
          {loading ? "Checking…" : "Drive time now"}
        </button>
      )}
      {error && (
        <p role="status" className="text-xs">
          {error}
        </p>
      )}
      {data && (
        <Modal
          isOpen
          onClose={() => setData(null)}
          title="Driving time now"
          subtitle="TomTom Traffic"
        >
          <p className="text-2xl font-bold">
            {data.minutes} min · {(data.distanceMeters / 1000).toFixed(1)} km
          </p>
          <p className="mt-3 text-sm font-normal">
            Driving through these stops now, without visits. Checked{" "}
            {new Date(data.checkedAt).toLocaleTimeString()}. Conditions may
            change.
          </p>
        </Modal>
      )}
    </>
  );
}
