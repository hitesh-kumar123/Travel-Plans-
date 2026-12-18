import { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  ArrowRight,
  Heart,
  CalendarDays,
  MapPin,
  ArrowLeft,
  Check,
  Users,
  Printer,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSavedPlaces } from "../destinations/useSavedPlaces";
import { destinationsApi } from "../../services/api/destinationsApi";
import { tripsApi } from "../../services/api/tripsApi";
import { getErrorMessage } from "../../services/api/client";
import {
  today,
  shiftStops,
  draftId,
  plusDays,
  cityKey,
  daysIn,
  styles,
  themes,
  suggest,
  dateLabel,
} from "../../services/planner";
import Button from "../../components/Button";
import PlaceImage from "../../components/PlaceImage";
import TripItineraryTab from "./tabs/TripItineraryTab";

const guestDraft = "packgo:guest-plan";
function getDraft(key) {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(key));
    if (parsed?.planning && Array.isArray(parsed.activities))
      return { ...parsed, localKey: parsed.localKey || draftId() };
  } catch {
    /* Session storage is optional for preview. */
  }
  return null;
}
function initialForm(params) {
  const startDate = plusDays(today(), 1);
  return {
    destination: params.get("city") || "",
    origin: "",
    startDate,
    endDate: plusDays(startDate, 2),
    travellers: 2,
    style: "Budget",
    pace: "Balanced",
    budget: "",
    interests: [],
    transport: "",
  };
}
function Planner({ params, owner, isAuthenticated }) {
  const navigate = useNavigate();
  const { ids, busy } = useSavedPlaces();
  const key = isAuthenticated ? "packgo:plan:" + owner : guestDraft;
  const resume = params.has("resume") && isAuthenticated;
  const [trip, setTrip] = useState(
    () => (resume && getDraft(guestDraft)) || getDraft(key),
  );
  const [editing, setEditing] = useState(
    () =>
      (params.has("city") || params.has("saved")) &&
      (!trip || trip.source !== params.toString()),
  );
  const [form, setForm] = useState(() => initialForm(params));
  const [catalogue, setCatalogue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [stored, setStored] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const focusId = params.get("place");
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    destinationsApi
      .catalogue(controller.signal)
      .then(({ data, cached }) => {
        if (!controller.signal.aborted) {
          setCatalogue(data);
          setOffline(Boolean(cached));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setOffline(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    if (!trip) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(trip));
      setStored(true);
      if (resume) sessionStorage.removeItem(guestDraft);
    } catch {
      setStored(false);
    }
  }, [trip, key, resume]);
  const city = cityKey(form.destination);
  const cities = [
    ...new Set(catalogue.map((p) => p.city).filter(Boolean)),
  ].sort();
  const savedCities = [
    ...new Set(catalogue.filter((p) => ids.includes(p._id)).map((p) => p.city)),
  ];
  const matches = catalogue
    .filter((p) => city && cityKey(p.city) === city)
    .sort(
      (a, b) =>
        Number(b._id === focusId) - Number(a._id === focusId) ||
        Number(ids.includes(b._id)) - Number(ids.includes(a._id)) ||
        (b.rating || 0) - (a.rating || 0),
    );
  const example = city ? matches : catalogue.filter((p) => p.city === "Jaipur");
  const hero =
    example.find((p) => p._id === focusId) ||
    example.find((p) => p.name === "Hawa Mahal") ||
    example[0];
  function update(k, v) {
    setForm((prev) => ({
      ...prev,
      [k]: v,
      ...(k === "startDate" && v && v > prev.endDate ? { endDate: v } : {}),
    }));
  }
  function field(k) {
    return {
      name: k,
      value: form[k],
      onChange: (e) => update(k, e.target.value),
      className: "plan-input",
    };
  }
  function build(e) {
    e.preventDefault();
    if (!form.destination.trim()) return setError("Enter a city.");
    const keep = e.nativeEvent.submitter?.value === "keep";
    if (
      trip &&
      !keep &&
      !window.confirm("Replace this draft and its stops with a new plan?")
    )
      return;
    const { origin, style, pace, interests, startDate, endDate } = form;
    const draft = {
      localKey: (keep && trip?.localKey) || draftId(),
      source: params.toString(),
      destination:
        matches.find(
          (p) => p.city.toLowerCase() === form.destination.trim().toLowerCase(),
        )?.city ||
        matches[0]?.city ||
        form.destination.trim(),
      startDate,
      endDate,
      budget: Number(form.budget),
      planning: {
        origin: origin.trim(),
        style,
        pace,
        interests,
        travellers: Number(form.travellers),
        ...styles[style],
        ...(trip?.planning.style === style
          ? {
              room: trip.planning.room,
              food: trip.planning.food,
              local: trip.planning.local,
            }
          : {}),
        transport: form.transport === "" ? null : Number(form.transport),
      },
      activities: [],
    };
    if (keep) {
      const shifted = shiftStops(trip, draft);
      if (!shifted)
        return setError(
          "The shorter trip would exclude a stop. Extend the dates or move that stop first.",
        );
      draft.activities = shifted;
    } else
      draft.activities = suggest(draft, matches, ids, focusId).map((a) => ({
        ...a,
        _id: draftId(),
      }));
    setTrip(draft);
    setEditing(false);
    setError("");
    window.scrollTo(0, 0);
  }
  function revise() {
    setForm({
      ...trip,
      ...trip.planning,
      transport: trip.planning.transport ?? "",
      budget: trip.budget || "",
    });
    setEditing(true);
    setError("");
    window.scrollTo(0, 0);
  }
  function clear() {
    if (!window.confirm("Discard this draft from this tab?")) return;
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* No persistent draft. */
    }
    setTrip(null);
    setEditing(true);
    setForm(initialForm(new URLSearchParams()));
    setError("");
    navigate("/plan", { replace: true });
  }
  async function save() {
    if (!isAuthenticated) {
      if (!stored)
        return setError(
          "Enable browser storage to keep your plan through sign-in. You can also print it now.",
        );
      navigate("/login", {
        state: { from: { pathname: "/plan", search: "?resume=1" } },
      });
      return;
    }
    setSaving(true);
    setError("");
    try {
      const activities = trip.activities.map((stop) => {
        const item = { ...stop };
        delete item._id;
        return item;
      });
      const { destination, startDate, endDate, budget, planning } = trip;
      const { data } = await tripsApi.create({
        destination,
        startDate,
        endDate,
        budget,
        planning,
        activities,
      });
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* Already saved on server. */
      }
      navigate("/trips/" + data._id + "?tab=itinerary", { replace: true });
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Could not save your plan. Your draft is still here.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }
  if (trip && !editing) {
    const planned = trip.activities;
    const skipped = catalogue.filter(
      (p) =>
        (p._id === focusId || ids.includes(p._id)) &&
        cityKey(p.city) === cityKey(trip.destination) &&
        !planned.some((a) => a.placeId === p._id),
    );
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-24 sm:pt-28 pb-16 space-y-6">
        <div className="flex items-center justify-between gap-4 text-sm text-primary font-semibold">
          <button
            onClick={revise}
            className="inline-flex gap-2 items-center min-h-11"
          >
            <ArrowLeft size={16} />
            Change trip details
          </button>
          <button onClick={clear} className="min-h-11">
            Discard draft
          </button>
        </div>
        <header className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-xs uppercase tracking-widest text-secondary font-semibold mb-2">
              Your draft · {trip.planning.pace} pace
            </p>
            {trip.planning.origin && (
              <p className="text-sm text-on-surface-variant mb-1 wrap-anywhere">
                From {trip.planning.origin} to
              </p>
            )}
            <h1 className="text-4xl sm:text-5xl font-bold wrap-anywhere">
              {trip.destination}
            </h1>
            <p className="text-sm mt-3 text-on-surface-variant">
              {dateLabel(trip.startDate)} – {dateLabel(trip.endDate)} ·{" "}
              {daysIn(trip)} {daysIn(trip) === 1 ? "day" : "days"} ·{" "}
              {planned.length} {planned.length === 1 ? "stop" : "stops"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer size={17} className="mr-2" />
              Print / PDF
            </Button>
            <Button loading={saving} onClick={save}>
              {isAuthenticated ? "Save to My Journey" : "Sign in to save"}
              <ArrowRight size={17} className="ml-2" />
            </Button>
          </div>
        </header>
        <p role="status" className="text-sm text-on-surface-variant">
          {stored
            ? "Draft kept in this browser tab."
            : "Browser storage unavailable. Keep this page open."}{" "}
          {planned.length
            ? "Edit stops and costs before saving."
            : "No stops planned yet. Add places manually or try another city."}{" "}
          {skipped.length > 0 &&
            "Not scheduled yet: " +
              skipped.map((p) => p.name).join(", ") +
              ". Check closure days or add a stop."}
        </p>
        {error && (
          <p role="alert" className="text-error">
            {error}
          </p>
        )}
        <TripItineraryTab
          trip={trip}
          onTripUpdated={setTrip}
          catalogue={catalogue}
        />
      </main>
    );
  }
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-24 sm:pt-28 pb-16">
      <header className="mb-7">
        <p className="text-secondary text-xs uppercase tracking-[0.2em] font-semibold mb-2">
          Trip planner
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold">
          Plan your <em className="text-primary">getaway.</em>
        </h1>
        <p className="mt-3 text-on-surface-variant">
          Choose a city and get an editable day-by-day itinerary. No sign-in
          needed to start.
        </p>
      </header>
      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-7 items-start">
        <form
          onSubmit={build}
          className="bg-white border border-outline-variant/60 shadow-sm rounded-3xl p-5 sm:p-7 space-y-5 min-w-0"
        >
          {trip && (
            <button
              type="button"
              className="text-primary font-semibold underline text-sm"
              onClick={() => setEditing(false)}
            >
              Back to {trip.destination} draft
            </button>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="plan-label">
              Destination city
              <input
                {...field("destination")}
                list="plan-cities"
                placeholder="e.g. Jaipur"
                autoComplete="off"
                required
                maxLength={100}
              />
              <datalist id="plan-cities">
                {cities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label className="plan-label">
              Starting from <span className="font-normal">(optional)</span>
              <input
                {...field("origin")}
                placeholder="e.g. Delhi"
                maxLength={100}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              ...new Set([
                ...savedCities,
                "Jaipur",
                "Mumbai",
                "Delhi",
                "Udaipur",
              ]),
            ]
              .slice(0, 6)
              .map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-pressed={cityKey(c) === city}
                  className="plan-chip"
                  onClick={() => update("destination", c)}
                >
                  {savedCities.includes(c) && (
                    <Heart size={13} fill="currentColor" />
                  )}
                  {c}
                </button>
              ))}
          </div>
          {city && !loading && (
            <p role="status" className="text-sm text-secondary">
              {matches.length
                ? matches.length +
                  " places available · " +
                  matches.filter((p) => ids.includes(p._id)).length +
                  " saved. Saved places get priority."
                : "No listed stops for this city. You can still build a manual itinerary."}
            </p>
          )}
          <div className="grid grid-cols-2 gap-x-3 sm:gap-x-5 gap-y-4">
            <label className="plan-label">
              <CalendarDays size={15} className="inline mr-1" />
              Start date
              <input
                {...field("startDate")}
                type="date"
                min={today()}
                required
              />
            </label>
            <label className="plan-label">
              End date
              <input
                {...field("endDate")}
                type="date"
                min={form.startDate || today()}
                max={form.startDate ? plusDays(form.startDate, 30) : undefined}
                required
              />
            </label>
            <label className="plan-label">
              <Users size={15} className="inline mr-1" />
              Travellers
              <input
                {...field("travellers")}
                type="number"
                min="1"
                max="50"
                required
              />
            </label>
            <label className="plan-label">
              Total budget (₹)
              <input
                {...field("budget")}
                type="number"
                placeholder="Optional"
                min="0"
              />
            </label>
            <label className="plan-label">
              Travel style
              <select {...field("style")}>
                {Object.keys(styles).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="plan-label">
              Daily pace
              <select {...field("pace")}>
                {["Relaxed", "Balanced", "Packed"].map((s, i) => (
                  <option key={s} value={s}>
                    {s} · {i + 2} stops
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="plan-label block">
            Return travel for the whole group (₹)
            <input
              {...field("transport")}
              type="number"
              min="0"
              step="0.01"
              placeholder="Optional · add your fare if known"
            />
          </label>
          <fieldset>
            <legend className="plan-label mb-2">What do you enjoy?</legend>
            <div className="flex flex-wrap gap-2">
              {themes.map((theme) => {
                const selected = form.interests.includes(theme);
                return (
                  <button
                    type="button"
                    key={theme}
                    className="plan-chip"
                    aria-pressed={selected}
                    onClick={() =>
                      update(
                        "interests",
                        selected
                          ? form.interests.filter((t) => t !== theme)
                          : [...form.interests, theme],
                      )
                    }
                  >
                    {selected && <Check size={15} />}
                    {theme}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {offline && (
            <p className="text-sm" role="alert">
              {catalogue.length
                ? "Using previously downloaded places."
                : "Place suggestions unavailable."}{" "}
              <button
                type="button"
                className="underline"
                onClick={() => setAttempt((a) => a + 1)}
              >
                Retry
              </button>{" "}
              {catalogue.length ? "when connected." : "or plan manually."}
            </p>
          )}
          {error && (
            <p role="alert" className="text-error">
              {error}
            </p>
          )}
          {trip && cityKey(trip.destination) === city && (
            <Button
              type="submit"
              value="keep"
              variant="outline"
              className="w-full"
            >
              Update details and keep stops
            </Button>
          )}
          <Button
            type="submit"
            className="w-full"
            size="lg"
            loading={loading}
            disabled={busy}
          >
            {trip
              ? "Generate new stops"
              : city && !matches.length
                ? "Start blank itinerary"
                : "Build my itinerary"}
            <ArrowRight size={18} className="ml-2" />
          </Button>
        </form>
        <aside className="space-y-5 min-w-0 lg:sticky lg:top-24">
          {hero && (
            <div className="relative rounded-3xl overflow-hidden bg-primary">
              <PlaceImage
                images={hero.images}
                alt={hero.name}
                className="w-full aspect-[5/4] object-cover"
                loading="eager"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 text-white pr-4">
                <span className="flex items-center gap-1.5 text-sm">
                  <MapPin size={15} />
                  {hero.city}, {hero.state}
                </span>
                <h2 className="text-3xl mt-1 font-bold">{hero.name}</h2>
              </div>
            </div>
          )}
          <div className="p-5 rounded-2xl bg-secondary-container/40">
            <h2 className="text-xl font-bold">
              {city
                ? "Your " + form.pace.toLowerCase() + " itinerary"
                : "How it works"}
            </h2>
            <p className="mt-2 leading-relaxed text-sm">
              We group nearby sights, skip known weekly closures and leave room
              for travel. Adjust your stops, ticket fees and daily costs before
              saving.
            </p>
            <Link
              className="inline-flex gap-2 text-sm items-center font-semibold text-secondary mt-4"
              to="/explore?tab=saved"
            >
              <Heart size={16} />
              View saved places
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
export default function PlannerPage() {
  const { user, isAuthenticated, loading } = useAuth();
  const { search } = useLocation();
  const owner = user?._id || user?.id || "guest";
  if (loading)
    return (
      <p role="status" className="pt-28 text-center">
        Opening planner…
      </p>
    );
  return (
    <Planner
      key={owner + search}
      owner={owner}
      isAuthenticated={isAuthenticated}
      params={new URLSearchParams(search)}
    />
  );
}
