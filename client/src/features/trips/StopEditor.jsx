import { useState } from "react";
import { MapPin } from "lucide-react";
import Button from "../../components/Button";
import FormField from "../../components/FormField";
import Modal from "../../components/Modal";
import { dateKey, stopFor, closedOn, draftId } from "../../services/planner";
import { tripsApi } from "../../services/api/tripsApi";
import { getErrorMessage } from "../../services/api/client";
import { useSavedPlaces } from "../destinations/useSavedPlaces";

export default function StopEditor({
  trip,
  initial,
  places = [],
  onClose,
  onTripUpdated,
}) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const { ids } = useSavedPlaces();
  const editing = Boolean(initial._id);
  function field(name) {
    return {
      name,
      value: form[name] ?? "",
      onChange: (e) =>
        setForm({
          ...form,
          [name]: e.target.value,
          ...((name === "location" || name === "name") && form.placeId
            ? {
                placeId: undefined,
                coordinates: undefined,
                weeklyOff: undefined,
              }
            : {}),
        }),
    };
  }
  async function submit(e) {
    e.preventDefault();
    if (!form.name?.trim()) return setError("Enter a name for this stop.");
    if (
      form.placeId &&
      trip.activities.some(
        (s) =>
          s._id !== form._id &&
          s.placeId === form.placeId &&
          dateKey(s.date) === form.date &&
          (s.time || "") === (form.time || ""),
      )
    )
      return setError("This place is already scheduled at this time.");
    setSaving(true);
    const item = {
      ...form,
      name: form.name.trim(),
      fee: form.fee == null || form.fee === "" ? null : Number(form.fee),
      duration: form.duration ? Number(form.duration) : undefined,
      time: form.time || undefined,
      ...(trip.editor ? { fee: undefined, notes: undefined } : {}),
    };
    const activities = editing
      ? trip.activities.map((s) => (s._id === item._id ? item : s))
      : [...trip.activities, item];
    try {
      if (trip._id) {
        const { data } = await tripsApi.update(trip._id, {
          activities,
          revision: trip.__v,
        });
        onTripUpdated(data);
      } else {
        if (!editing) item._id = draftId();
        onTripUpdated({ ...trip, activities });
      }
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save this stop."));
    } finally {
      setSaving(false);
    }
  }
  const saved = places.filter((p) => ids.includes(p._id));
  const rest = places.filter((p) => !ids.includes(p._id));
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={editing ? "Edit activity" : "Add to itinerary"}
      subtitle={trip.destination}
    >
      <form onSubmit={submit} className="space-y-4">
        {!editing && places.length > 0 && (
          <label className="block text-sm font-semibold">
            Pick a place or enter your own
            <select
              className="plan-input"
              value={form.placeId || ""}
              onChange={(e) => {
                const place = places.find((p) => p._id === e.target.value);
                setForm(
                  place
                    ? stopFor(place, form.date, form.time)
                    : { date: form.date, time: form.time },
                );
              }}
            >
              <option value="">Custom activity</option>
              {saved.length > 0 && (
                <optgroup label="Saved places">
                  {saved.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} · {p.city}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="In this city">
                {rest.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
        )}
        <FormField
          label="Activity title"
          required
          {...field("name")}
          placeholder="e.g. Sunset walk"
        />
        <FormField
          label="Location"
          icon={MapPin}
          {...field("location")}
          placeholder="Landmark or address"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            label="Date"
            type="date"
            required
            min={dateKey(trip.startDate)}
            max={dateKey(trip.endDate)}
            {...field("date")}
          />
          <FormField
            label="Start time (local)"
            type="time"
            {...field("time")}
          />
          <FormField
            label="Duration in minutes"
            type="number"
            min="1"
            max="1440"
            {...field("duration")}
          />
          {!trip.editor && (
            <FormField
              label="Fee per person (₹)"
              type="number"
              min="0"
              step="0.01"
              {...field("fee")}
              placeholder="Unknown"
            />
          )}
        </div>
        {closedOn(form.weeklyOff, form.date) && (
          <p role="alert" className="text-error text-sm">
            Usually closed on {form.weeklyOff}. Check before visiting.
          </p>
        )}
        {!trip.editor && (
          <FormField
            as="textarea"
            rows={2}
            label="Private notes"
            {...field("notes")}
          />
        )}
        {error && (
          <p role="alert" className="text-error">
            {error}
          </p>
        )}
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save activity
          </Button>
        </div>
      </form>
    </Modal>
  );
}
