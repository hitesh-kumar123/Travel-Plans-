import OfflineButton from "../OfflineButton";
import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import Button from "../../../components/Button";
import { tripsApi } from "../../../services/api/tripsApi";
import { destinationsApi } from "../../../services/api/destinationsApi";
import { getErrorMessage } from "../../../services/api/client";
import { cityKey, dateKey } from "../../../services/planner";
import { useSavedPlaces } from "../../destinations/useSavedPlaces";
import DailyRoute from "../DailyRoute";
import TravelLinks from "../TravelLinks";
import StopEditor from "../StopEditor";
import PlanCosts from "../PlanCosts";

export default function TripItineraryTab({
  trip,
  onTripUpdated,
  catalogue,
  localCopy = false,
}) {
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [records, setRecords] = useState([]);
  const { ids } = useSavedPlaces();
  useEffect(() => {
    if (catalogue) return;
    const controller = new AbortController();
    destinationsApi
      .catalogue(controller.signal)
      .then((res) => setRecords(res.data))
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Place suggestions unavailable. You can still add a custom stop.",
          );
      });
    return () => controller.abort();
  }, [catalogue]);
  const places = (catalogue || records).filter(
    (p) =>
      cityKey(p.city) === cityKey(trip.destinationCity || trip.destination) ||
      ids.includes(p._id) ||
      trip.activities.some((a) => a.placeId === p._id),
  );
  function openActivity(s, date) {
    setEditing(
      s
        ? { ...s, date: dateKey(s.date) || dateKey(trip.startDate) }
        : { date: date || dateKey(trip.startDate) },
    );
  }
  async function remove(s) {
    if (loading || !window.confirm("Remove " + s.name + " from the itinerary?"))
      return;
    const activities = trip.activities.filter((a) => a._id !== s._id);
    if (!trip._id) return onTripUpdated({ ...trip, activities });
    setLoading(true);
    setError("");
    try {
      onTripUpdated(
        (await tripsApi.update(trip._id, { activities, revision: trip.__v }))
          .data,
      );
    } catch (err) {
      setError(getErrorMessage(err, "Could not remove this activity."));
    } finally {
      setLoading(false);
    }
  }
  return (
    <div
      className={
        trip.planning || !trip.editor
          ? "grid lg:grid-cols-[minmax(0,1fr)_20rem] gap-8 items-start"
          : ""
      }
    >
      {(trip.planning || !trip.editor) && (
        <aside className="space-y-5 lg:col-start-2 lg:row-start-1">
          {trip.planning && (
            <PlanCosts trip={trip} onTripUpdated={onTripUpdated} />
          )}
          {!trip.editor && <TravelLinks trip={trip} />}
        </aside>
      )}
      <div className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/60 pb-4">
          <h2 className="text-2xl font-bold">Daily itinerary</h2>
          <Button size="sm" disabled={loading} onClick={() => openActivity()}>
            <Plus size={16} className="mr-1.5" />
            Add activity
          </Button>
        </div>
        {!localCopy && !trip.editor && <OfflineButton trip={trip} />}
        {error && (
          <p role="alert" className="text-error">
            {error}
          </p>
        )}
        <DailyRoute
          trip={trip}
          places={places}
          openActivity={openActivity}
          loading={loading}
          remove={remove}
        />
      </div>
      {editing && (
        <StopEditor
          trip={trip}
          initial={editing}
          places={places}
          onTripUpdated={onTripUpdated}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
