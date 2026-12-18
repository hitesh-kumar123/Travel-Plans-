import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { tripsApi } from "../../services/api/tripsApi";
import { destinationsApi } from "../../services/api/destinationsApi";
import { getErrorMessage } from "../../services/api/client";
import { AlertCircle, ArrowRight, X } from "lucide-react";

// Follow trip date changes only for stays that mirrored the trip dates.
function stayDate(stay, previous, next) {
  if (!stay) return next;
  if (stay.slice(0, 10) !== previous?.slice(0, 10)) return stay;
  return next + stay.slice(10);
}

export const CreateTripModal = ({
  isOpen,
  onClose,
  trip,
  initialDestination = "",
  initialDestinationId,
  onTripCreated,
}) => {
  const [formData, setFormData] = useState({
    destination: trip?.destination ?? initialDestination,
    destinationId: trip?.destinationId ?? initialDestinationId,
    startDate: trip?.startDate?.slice(0, 10) ?? "",
    endDate: trip?.endDate?.slice(0, 10) ?? "",
    budget: trip?.budget ?? "",
    description: trip?.description ?? "",
    travellers: trip?.planning?.travellers ?? 1,
    origin: trip?.planning?.origin || "",
    status: trip?.status ?? "planned",
    stayRef: trip?.accommodation?.bookingRef || "",
    transportRef: trip?.transportation?.bookingRef || "",
    accommodationName: trip?.accommodation?.name ?? "",
    transportType: trip?.transportation?.type ?? "",
  });

  const [suggesting, setSuggesting] = useState(false);
  const [autocompleteResults, setAutocompleteResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (initialDestination) {
      setFormData((prev) => ({
        ...prev,
        destination: initialDestination,
        destinationId: initialDestinationId,
      }));
    }
  }, [initialDestination, initialDestinationId]);

  useEffect(() => {
    const q = formData.destination.trim();
    if (!suggesting || formData.destinationId || q.length < 2) {
      setAutocompleteResults([]);
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await destinationsApi.search(q);
        if (active && Array.isArray(res.data)) {
          setAutocompleteResults(res.data);
        }
      } catch (err) {
        console.warn("Autocomplete error:", err);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [suggesting, formData.destination, formData.destinationId]);

  const ref = useRef(null);
  useEffect(() => {
    if (!isOpen) return;
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);
  if (!isOpen) return null;

  const todayStr =
    trip || formData.status !== "planned"
      ? undefined
      : new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.destination.trim()) {
      setError("Please specify a destination.");
      return;
    }
    if (!formData.startDate || !formData.endDate) {
      setError("Please select start and end travel dates.");
      return;
    }
    if (new Date(formData.endDate) < new Date(formData.startDate)) {
      setError("End date must be on or after start date.");
      return;
    }

    setLoading(true);

    const payload = {
      destination: formData.destination.trim(),
      destinationId: formData.destinationId,
      startDate: formData.startDate,
      endDate: formData.endDate,
      description: formData.description.trim(),
      budget: formData.budget ? Number(formData.budget) : 0,
      status: formData.status,
    };

    if (trip?.planning)
      payload.planning = {
        ...trip.planning,
        travellers: Number(formData.travellers),
        origin: formData.origin.trim(),
      };
    if (
      formData.accommodationName ||
      trip?.accommodation?.name ||
      formData.stayRef ||
      trip?.accommodation?.bookingRef
    ) {
      payload.accommodation = {
        ...trip?.accommodation,
        name: formData.accommodationName.trim(),
        bookingRef: formData.stayRef.trim(),
        checkIn: stayDate(
          trip?.accommodation?.checkIn,
          trip?.startDate,
          formData.startDate,
        ),
        checkOut: stayDate(
          trip?.accommodation?.checkOut,
          trip?.endDate,
          formData.endDate,
        ),
      };
    }

    if (
      formData.transportType ||
      trip?.transportation?.type ||
      formData.transportRef ||
      trip?.transportation?.bookingRef
    ) {
      payload.transportation = {
        ...trip?.transportation,
        type: formData.transportType.trim(),
        bookingRef: formData.transportRef.trim(),
      };
    }

    try {
      const res = trip
        ? await tripsApi.update(trip._id, payload)
        : await tripsApi.create(payload);
      onClose();
      if (onTripCreated) {
        onTripCreated(res.data);
      } else {
        navigate(`/trips/${res.data._id}`);
      }
    } catch (err) {
      ref.current?.scrollTo(0, 0);
      setError(
        getErrorMessage(err, "Failed to save trip. Please check your inputs."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={ref}
      onCancel={onClose}
      aria-label={trip ? "Edit trip" : "Create trip"}
      className="fixed m-auto w-[92vw] max-w-2xl max-h-[90dvh] rounded-2xl bg-surface shadow-xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="relative p-5 sm:p-8">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-2 right-2 text-[#877369] hover:text-[#1C1B1B] transition-colors p-2"
          aria-label="Close Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="pr-6 mb-6 space-y-2">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1C1B1B]">
            {trip ? "Edit your trip" : "Create your journey"}
          </h2>
          <p className="text-sm text-[#54433A]">
            Choose a place, travel dates and a budget.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded bg-[#FFDAD6]/60 border border-[#BA1A1A]/30 flex items-start gap-3 text-xs text-[#BA1A1A]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Destination */}
          <div
            className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setSuggesting(false);
            }}
          >
            <label
              className="block text-sm font-medium text-on-surface-variant mb-1"
              htmlFor="trip-destination"
            >
              Destination *
            </label>
            <input
              id="trip-destination"
              type="text"
              required
              value={formData.destination}
              autoComplete="off"
              onChange={(e) => {
                setSuggesting(true);
                setAutocompleteResults([]);
                setFormData({
                  ...formData,
                  destination: e.target.value,
                  destinationId: undefined,
                });
              }}
              placeholder="e.g. Hawa Mahal or Jaipur"
              className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-base text-[#1C1B1B] placeholder-[#76665d] focus:ring-0 focus:border-[#6C2F00] transition-colors"
            />

            {suggesting && autocompleteResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-[#FFFFFF] border border-[#DAC2B6] rounded shadow-lg max-h-48 overflow-y-auto">
                {autocompleteResults.map((item) => (
                  <button
                    key={item._id}
                    onMouseDown={(event) => event.preventDefault()}
                    type="button"
                    onClick={() => {
                      setFormData({
                        ...formData,
                        destination: item.name,
                        destinationId: item._id,
                      });
                      setSuggesting(false);
                    }}
                    className="w-full text-left px-4 py-3 text-xs hover:bg-[#F6F3F2] flex items-center justify-between border-b border-[#F0EDED] last:border-0"
                  >
                    <span className="font-semibold text-[#1C1B1B]">
                      {item.name}
                    </span>
                    <span className="text-[#877369]">
                      {item.city}, {item.state}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                className="block text-sm font-medium text-on-surface-variant mb-1"
                htmlFor="trip-start-date"
              >
                Start Date *
              </label>
              <input
                id="trip-start-date"
                type="date"
                required
                min={todayStr}
                value={formData.startDate}
                onChange={(e) =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-base text-[#1C1B1B] focus:ring-0 focus:border-[#6C2F00] transition-colors"
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-on-surface-variant mb-1"
                htmlFor="trip-end-date"
              >
                End Date *
              </label>
              <input
                id="trip-end-date"
                type="date"
                required
                min={formData.startDate || todayStr}
                value={formData.endDate}
                onChange={(e) =>
                  setFormData({ ...formData, endDate: e.target.value })
                }
                className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-base text-[#1C1B1B] focus:ring-0 focus:border-[#6C2F00] transition-colors"
              />
            </div>
          </div>

          {trip?.planning && (
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="plan-label">
                Travellers
                <input
                  className="plan-input"
                  type="number"
                  min="1"
                  max="50"
                  required
                  value={formData.travellers}
                  onChange={(e) =>
                    setFormData({ ...formData, travellers: e.target.value })
                  }
                />
              </label>
              <label className="plan-label">
                Starting from
                <input
                  className="plan-input"
                  maxLength={100}
                  value={formData.origin}
                  onChange={(e) =>
                    setFormData({ ...formData, origin: e.target.value })
                  }
                />
              </label>
            </div>
          )}
          {/* Budget & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                className="block text-sm font-medium text-on-surface-variant mb-1"
                htmlFor="trip-budget"
              >
                Target Budget (INR)
              </label>
              <input
                id="trip-budget"
                type="number"
                min="0"
                value={formData.budget}
                onChange={(e) =>
                  setFormData({ ...formData, budget: e.target.value })
                }
                placeholder="e.g. 25000"
                className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-base text-[#1C1B1B] placeholder-[#76665d] focus:ring-0 focus:border-[#6C2F00] transition-colors"
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-on-surface-variant mb-1"
                htmlFor="trip-status"
              >
                Journey Status
              </label>
              <select
                id="trip-status"
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-base text-[#1C1B1B] focus:ring-0 focus:border-[#6C2F00] transition-colors"
              >
                <option value="planned">Planned</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              ["accommodationName", "Stay", "Hotel or homestay"],
              ["transportType", "Transport", "Train, car or flight"],
              ["stayRef", "Stay reference (private)", "Hotel booking number"],
              [
                "transportRef",
                "Transport reference (private)",
                "Flight or train booking number",
              ],
            ].map(([key, label, hint]) => (
              <label
                key={key}
                className="text-sm font-medium text-on-surface-variant"
              >
                {label}
                <input
                  className="block w-full mt-1 py-3 border-b border-outline-variant text-base font-normal"
                  placeholder={hint}
                  value={formData[key]}
                  onChange={(e) =>
                    setFormData({ ...formData, [key]: e.target.value })
                  }
                />
              </label>
            ))}
          </div>
          {/* Notes */}
          <div>
            <label
              className="block text-sm font-medium text-on-surface-variant mb-1"
              htmlFor="trip-notes"
            >
              Notes
            </label>
            <textarea
              id="trip-notes"
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Notes about travel companions, preferred pace, must-see places..."
              className="w-full bg-transparent border-0 border-b border-[#DAC2B6] py-3 text-base text-[#1C1B1B] placeholder-[#76665d] focus:ring-0 focus:border-[#6C2F00] transition-colors resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap-reverse items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 min-h-11 rounded-xl text-sm font-medium hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="primary-action px-3"
            >
              <span>
                {loading
                  ? "Saving..."
                  : trip
                    ? "Save changes"
                    : "Create Journey"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
};

export default CreateTripModal;
