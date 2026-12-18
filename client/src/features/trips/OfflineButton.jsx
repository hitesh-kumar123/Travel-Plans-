import { useState } from "react";
import { Download } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { makeCopy, previousCopy, writeCopy } from "../../services/offlineTrips";

export default function OfflineButton({ trip }) {
  const { user } = useAuth();
  const owner = user?._id || user?.id || "guest";
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    const prior = previousCopy(owner, trip);
    if (prior?.dirty) {
      setMessage(
        "This copy has unsynced edits. Open Offline trips to review them.",
      );
      return;
    }
    if (
      !window.confirm(
        "Store this itinerary, notes and budget in this browser? Use only a personal device. The copy stays until you remove it or clear site data.",
      )
    )
      return;
    setBusy(true);
    try {
      writeCopy(owner, makeCopy(trip, prior?.key));
      if (import.meta.env.PROD && "serviceWorker" in navigator) {
        const ready = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((resolve) => setTimeout(() => resolve(null), 9000)),
        ]);
        if (ready?.active) {
          setMessage("Available offline on this device.");
          return;
        }
      }
      setMessage(
        "Copy stored. Offline reopening needs a supported browser and the production build on HTTPS or localhost.",
      );
    } catch {
      setMessage("Storage unavailable. Try Print / Save as PDF.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-x-4 text-primary font-semibold text-sm">
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="inline-flex gap-2 items-center min-h-11"
      >
        <Download size={16} />
        {busy ? "Preparing offline access…" : "Save offline"}
      </button>
      <Link
        to="/offline"
        className="underline underline-offset-4 min-h-11 inline-flex items-center"
      >
        Offline trips
      </Link>
      {message && (
        <p className="w-full text-sm font-normal" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
