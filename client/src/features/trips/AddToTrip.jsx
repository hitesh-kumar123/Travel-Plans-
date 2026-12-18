import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { dateKey, stopFor, cityKey } from "../../services/planner";
import { tripsApi } from "../../services/api/tripsApi";
import Modal from "../../components/Modal";
import StopEditor from "./StopEditor";

export default function AddToTrip({ place }) {
  const navigate = useNavigate();
  const [trips, setTrips] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const nearby = (t) =>
    cityKey(t.destinationCity || t.destination) === cityKey(place.city);
  async function load() {
    setError(false);
    setLoading(true);
    setTrips([]);
    try {
      const list = [];
      let page = 1;
      while (true) {
        const { data } = await tripsApi.getAll({ page, limit: 100 });
        list.push(...data.data);
        if (page >= data.pagination.totalPages) break;
        page++;
      }
      setTrips((current) =>
        current === null
          ? null
          : list.sort((a, b) => Number(nearby(b)) - Number(nearby(a))),
      );
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <button
        className="bg-white/95 rounded-xl text-sm font-semibold text-primary px-4 min-h-11"
        type="button"
        onClick={load}
      >
        Add to existing trip
      </button>
      {trips && !selected && (
        <Modal
          isOpen
          title="Choose a trip"
          subtitle={place.name}
          onClose={() => setTrips(null)}
        >
          {loading ? (
            <p role="status">Loading trips…</p>
          ) : error ? (
            <button onClick={load}>Could not load trips. Retry</button>
          ) : trips.length === 0 ? (
            <Link
              className="underline"
              to={
                "/plan?" +
                new URLSearchParams({ city: place.city, place: place._id })
              }
            >
              Plan your first trip
            </Link>
          ) : (
            trips.map((t) => (
              <button
                key={t._id}
                type="button"
                onClick={() => setSelected(t)}
                className="block w-full text-left py-3 border-b border-outline-variant/50 hover:bg-surface-container"
              >
                <span className="font-semibold">{t.destination}</span>
                <span className="block text-sm">
                  {dateKey(t.startDate)} – {dateKey(t.endDate)} · {t.status}
                </span>
              </button>
            ))
          )}
        </Modal>
      )}
      {selected && (
        <StopEditor
          trip={selected}
          initial={stopFor(place, dateKey(selected.startDate), "")}
          onClose={() => {
            setSelected(null);
            setTrips(null);
          }}
          onTripUpdated={(t) => navigate("/trips/" + t._id + "?tab=itinerary")}
        />
      )}
    </>
  );
}
