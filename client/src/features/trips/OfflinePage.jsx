import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, ArrowLeft, CloudUpload, Trash2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  makeCopy,
  readCopies,
  writeCopy,
  removeCopy,
  syncFields,
} from "../../services/offlineTrips";
import { getErrorMessage } from "../../services/api/client";
import { tripsApi } from "../../services/api/tripsApi";
import { dateKey, today } from "../../services/planner";
import Button from "../../components/Button";
import TripItineraryTab from "./tabs/TripItineraryTab";

function Library({ owner, guestKey }) {
  const [copies, setCopies] = useState(() => readCopies(owner));
  const guest =
    guestKey &&
    owner !== "guest" &&
    readCopies("guest").find((c) => c.key === guestKey && !c.remote);
  const [active, setActive] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const copy = copies.find((c) => c.key === active);
  function persist(next) {
    try {
      writeCopy(owner, next);
      setCopies(readCopies(owner));
      setMessage("");
      return true;
    } catch {
      setMessage(
        "This device could not store the change. Check browser storage.",
      );
      return false;
    }
  }
  function change(trip) {
    persist({ ...copy, trip, dirty: true, savedAt: Date.now() });
  }
  function remove(c) {
    if (
      !window.confirm(
        "Remove this device copy" +
          (c.dirty ? " and all unsynced changes" : "") +
          (c.remote
            ? "? The original trip stays in your account."
            : "? This may be your only copy."),
      )
    )
      return;
    try {
      removeCopy(owner, c.key);
      setCopies(readCopies(owner));
    } catch {
      setMessage("Could not remove the copy.");
    }
  }
  async function sync(asNew) {
    if (
      asNew &&
      !window.confirm(
        "Create a separate trip in your account using this offline copy?",
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      const fields = syncFields(copy);
      let result;
      if (asNew) {
        const { destination, budget, startDate, endDate } = copy.trip;
        result = await tripsApi.create({
          ...fields,
          destination,
          budget,
          startDate,
          endDate,
          status:
            dateKey(endDate) < today()
              ? "completed"
              : dateKey(startDate) < today()
                ? "ongoing"
                : "planned",
        });
      } else result = await tripsApi.update(copy.remote, fields);
      if (persist(makeCopy(result.data, copy.key)))
        setMessage("Synced to My Journey.");
    } catch (err) {
      setMessage(
        err.response?.status === 409
          ? "The online trip changed. Your offline edits are intact. Review the online trip or save these edits as a separate trip."
          : getErrorMessage(err, "Could not sync. Try again when online."),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="max-w-6xl mx-auto pt-28 px-4 sm:px-8 pb-20 min-h-[70vh] space-y-6">
      {copy && (
        <button
          onClick={() => {
            setActive("");
            setMessage("");
          }}
          disabled={busy}
          className="inline-flex items-center gap-2 text-primary font-semibold min-h-11"
        >
          <ArrowLeft size={17} />
          Offline trips
        </button>
      )}
      <h1 className="font-bold text-4xl">
        {copy ? copy.trip.destination : "Offline trips"}
      </h1>
      {message && (
        <p role="status" className="text-primary font-semibold">
          {message}
        </p>
      )}
      {copy ? (
        <fieldset className="min-w-0 space-y-5" disabled={busy}>
          <p className="text-sm">
            {copy.dirty ? "Changes saved on this device." : "Local copy."} Sync
            when connected. Live maps and traffic require internet.
          </p>
          <div className="flex gap-3 flex-wrap items-center">
            {copy.remote && (
              <>
                <Button
                  onClick={() => sync(false)}
                  disabled={!copy.dirty}
                  loading={busy}
                >
                  <CloudUpload size={17} className="mr-2" />
                  Sync changes
                </Button>
                <Link
                  to={"/trips/" + copy.remote + "?tab=itinerary"}
                  className="underline text-primary"
                >
                  Online trip
                </Link>
              </>
            )}
            {owner === "guest" && (
              <Link
                className="primary-action"
                to="/login"
                state={{
                  from: { pathname: "/offline", search: "?guest=" + copy.key },
                }}
              >
                Sign in to import
              </Link>
            )}
            {owner !== "guest" && (
              <Button onClick={() => sync(true)} variant="outline">
                Save as new trip
              </Button>
            )}
          </div>
          <label className="block font-semibold text-sm">
            Trip notes
            <textarea
              className="plan-input"
              rows={3}
              value={copy.trip.description || ""}
              onChange={(e) =>
                change({ ...copy.trip, description: e.target.value })
              }
            />
          </label>
          <TripItineraryTab localCopy trip={copy.trip} onTripUpdated={change} />
        </fieldset>
      ) : (
        <>
          <p className="max-w-2xl text-on-surface-variant">
            These copies stay on this device. Open an itinerary and select Save
            offline before leaving. Sign in to the same account to find its
            copies.
          </p>
          {guest &&
            !copies.some(
              (c) => c.key === guest.key || c.key === "import-" + guest.key,
            ) && (
              <Button
                onClick={() => {
                  const imported = { ...guest, key: "import-" + guest.key };
                  if (persist(imported)) setActive(imported.key);
                }}
              >
                Import guest copy of {guest.trip.destination}
              </Button>
            )}
          {copies.map((c) => (
            <div
              key={c.key}
              className="flex gap-4 items-center border rounded-2xl bg-white border-outline-variant p-5"
            >
              <button
                className="flex-1 text-left min-w-0"
                onClick={() => {
                  setActive(c.key);
                  setMessage("");
                }}
              >
                <span className="block font-serif text-2xl font-bold wrap-anywhere">
                  {c.trip.destination}
                </span>
                <span className="block text-sm mt-1">
                  {dateKey(c.trip.startDate)} – {dateKey(c.trip.endDate)} ·{" "}
                  {c.trip.activities.length} stops
                </span>
                <span className="text-xs text-secondary">
                  {c.dirty ? "Local edits · " : ""}Saved{" "}
                  {new Date(c.savedAt).toLocaleString("en-IN")}
                </span>
              </button>
              <button
                aria-label={"Remove offline copy of " + c.trip.destination}
                className="p-3 text-error"
                onClick={() => remove(c)}
              >
                <Trash2 size={19} />
              </button>
            </div>
          ))}
          {!copies.length && (
            <p className="flex items-center gap-2 text-sm">
              <Download size={17} />
              No copies saved here yet.
            </p>
          )}
          <Link className="primary-action" to="/plan">
            Open planner
          </Link>
        </>
      )}
    </main>
  );
}
export default function OfflinePage() {
  const { user } = useAuth();
  const owner = user?._id || user?.id || "guest";
  const [params] = useSearchParams();
  return <Library key={owner} owner={owner} guestKey={params.get("guest")} />;
}
