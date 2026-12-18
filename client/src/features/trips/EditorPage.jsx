import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Users, RefreshCw } from "lucide-react";
import { tripsApi } from "../../services/api/tripsApi";
import { getErrorMessage } from "../../services/api/client";
import Button from "../../components/Button";
import TripItineraryTab from "./tabs/TripItineraryTab";

function Editor({ token }) {
  const [trip, setTrip] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    tripsApi
      .getEditorTrip(token)
      .then(({ data }) => {
        if (active) {
          setTrip({ ...data, editor: true });
          setMessage("");
          setDirty(false);
        }
      })
      .catch((err) => {
        if (active)
          setMessage(getErrorMessage(err, "This editor link is unavailable."));
      });
    return () => {
      active = false;
    };
  }, [token, refresh]);
  useEffect(() => {
    if (!dirty) return;
    const ask = (e) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const activities = trip.activities.map((s) => ({
        ...s,
        _id: /^[a-f0-9]{24}$/.test(s._id) ? s._id : undefined,
      }));
      const { data } = await tripsApi.saveEditorTrip(token, {
        revision: trip.revision,
        activities,
      });
      setTrip({ ...data, editor: true });
      setDirty(false);
      setMessage("Changes saved for the group.");
    } catch (err) {
      setMessage(
        getErrorMessage(err, "Your changes are still in this tab. Try again."),
      );
    } finally {
      setBusy(false);
    }
  }
  function reload() {
    if (
      dirty &&
      !window.confirm(
        "Discard your unsaved changes and load the latest itinerary?",
      )
    )
      return;
    setTrip(null);
    setMessage("");
    setDirty(false);
    setRefresh((r) => r + 1);
  }
  return (
    <main className="mx-auto max-w-4xl pt-28 pb-20 px-4 sm:px-8 min-h-[70vh] space-y-5">
      <p className="text-secondary flex items-center gap-2 font-semibold">
        <Users size={18} />
        Group itinerary
      </p>
      <h1 className="text-4xl font-bold">
        {trip?.destination ||
          (message ? "Could not open itinerary" : "Opening itinerary…")}
      </h1>
      <p className="text-sm text-on-surface-variant">
        Edit the stops below, then save for everyone. Reload to see other
        travellers’ changes.
      </p>
      <div className="flex flex-wrap items-center gap-3 sticky top-[68px] z-20 bg-surface py-3">
        <Button onClick={save} disabled={!dirty} loading={busy}>
          {dirty ? "Save group changes" : "No unsaved changes"}
        </Button>
        <Button onClick={reload} variant="outline" disabled={busy}>
          <RefreshCw size={16} className="mr-2" />
          Reload
        </Button>
        {message && (
          <p role="status" className="w-full text-sm font-semibold">
            {message}
          </p>
        )}
      </div>
      {trip && (
        <fieldset disabled={busy}>
          <TripItineraryTab
            trip={trip}
            onTripUpdated={(draft) => {
              setTrip(draft);
              setDirty(true);
              setMessage("");
            }}
          />
        </fieldset>
      )}
    </main>
  );
}
export default function EditorPage() {
  const { token } = useParams();
  return <Editor key={token} token={token} />;
}
