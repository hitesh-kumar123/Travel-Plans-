import VisitInfo, { Traffic } from "./VisitInfo";
import { lazy, Suspense, useState } from "react";
import { createPortal } from "react-dom";
import {
  Pencil,
  Trash2,
  Map as MapIcon,
  Navigation,
  Plus,
  Printer,
} from "lucide-react";
import {
  dateKey,
  daysIn,
  groupDays,
  routeLink,
  point,
  kmBetween,
  travelMinutes,
  minutes,
  closedOn,
  dateLabel,
  money,
  estimate,
} from "../../services/planner";
import PlaceImage from "../../components/PlaceImage";
const RouteMap = lazy(() => import("./RouteMap"));

function Warning({ stop, previous }) {
  if (closedOn(stop.weeklyOff, stop.date))
    return (
      <p className="text-error text-sm">
        Usually closed on {stop.weeklyOff}. Choose another day.
      </p>
    );
  if (stop.time && minutes(stop.time) + (stop.duration || 0) > 1440)
    return (
      <p className="text-error text-sm">This stop extends past midnight.</p>
    );
  if (
    previous?.time &&
    stop.time &&
    minutes(stop.time) <
      minutes(previous.time) +
        (previous.duration || 0) +
        travelMinutes(kmBetween(previous, stop))
  )
    return (
      <p className="text-error text-sm">
        Check the timing. This may overlap the previous visit or travel time.
      </p>
    );
}
function Day({ trip, date, stops, places, openActivity, remove, loading }) {
  const [showMap, setShowMap] = useState(false);
  const dayNumber = date
    ? daysIn({ startDate: trip.startDate, endDate: date })
    : null;
  const city = trip.destinationCity || trip.destination;
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 className="text-xl font-bold">
          {date
            ? "Day " + dayNumber + " · " + dateLabel(date)
            : "Flexible date"}
        </h3>
        <div className="flex gap-4 text-sm font-semibold text-primary items-center flex-wrap">
          <Traffic stops={stops} />
          {stops.some(point) && (
            <button
              type="button"
              aria-expanded={showMap}
              className="min-h-11 inline-flex gap-1.5 items-center"
              onClick={() => setShowMap(!showMap)}
            >
              <MapIcon size={16} />
              {showMap ? "Hide map" : "Show map"}
            </button>
          )}
          {stops.length > 0 &&
            Array.from(
              { length: Math.max(1, Math.ceil((stops.length - 1) / 4)) },
              (_, index) => (
                <a
                  key={index}
                  href={routeLink(stops.slice(index * 4, index * 4 + 5), city)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-11 inline-flex gap-1.5 items-center"
                >
                  <Navigation size={15} />
                  Directions {stops.length > 5 ? index + 1 : ""}
                </a>
              ),
            )}
          <button
            type="button"
            disabled={loading}
            className="min-h-11 inline-flex gap-1 items-center"
            onClick={() => openActivity(null, date)}
          >
            <Plus size={16} />
            Add stop
          </button>
        </div>
      </div>
      {showMap && stops.some(point) && (
        <Suspense fallback={<p>Loading map…</p>}>
          <RouteMap stops={stops} />
        </Suspense>
      )}
      {!stops.length && (
        <p className="rounded-2xl p-5 border border-dashed border-outline-variant text-sm text-on-surface-variant">
          Free day. Add a place, a meal or a travel break.
        </p>
      )}
      {stops.map((s, i) => {
        const previous = stops[i - 1];
        const km = kmBetween(previous, s);
        const place = places?.find((p) => p._id === s.placeId);
        return (
          <div key={s._id}>
            {i > 0 && (
              <div className="ml-4 border-l border-dashed border-outline-variant pl-5 py-1 mb-3 text-xs text-on-surface-variant">
                {km > 0
                  ? km.toFixed(1) +
                    " km direct · allow ~" +
                    travelMinutes(km) +
                    " min"
                  : "Check travel time in Maps"}
              </div>
            )}
            <article className="flex items-start gap-3 sm:gap-4 p-4 rounded-2xl bg-white border border-outline-variant/60">
              {place?.images?.length ? (
                <PlaceImage
                  images={place.images}
                  alt={s.name}
                  className="size-14 sm:size-20 rounded-xl object-cover shrink-0"
                />
              ) : (
                <span className="rounded-full size-8 shrink-0 grid place-items-center bg-primary text-white text-sm font-semibold">
                  {i + 1}
                </span>
              )}
              <div className="flex-1 min-w-0 space-y-1 wrap-anywhere">
                <div className="flex flex-wrap gap-x-3 text-xs font-semibold text-primary">
                  <span>{s.time || "Flexible time"}</span>
                  {s.duration > 0 && <span>{s.duration} min</span>}
                  {s.fee != null && (
                    <span>{s.fee ? money(s.fee) + " each" : "Free entry"}</span>
                  )}
                </div>
                <h4 className="font-serif font-bold text-lg sm:text-xl">
                  {s.name}
                </h4>
                <a
                  href={routeLink([s], city)}
                  className="text-xs text-secondary underline underline-offset-4"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {s.location || "Open in Maps"} ↗
                </a>
                {s.notes && (
                  <p className="text-sm whitespace-pre-wrap mt-2">{s.notes}</p>
                )}
                {(s.placeId || place) && <VisitInfo place={s} />}
                <Warning stop={s} previous={previous} />
              </div>
              <div className="flex flex-col sm:flex-row shrink-0 -mr-2 -mt-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => openActivity(s)}
                  aria-label={"Edit " + s.name}
                  className="size-10 grid place-items-center rounded-full text-primary hover:bg-surface-container"
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => remove(s)}
                  aria-label={"Remove " + s.name}
                  className="size-10 grid place-items-center rounded-full text-error hover:bg-surface-container"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          </div>
        );
      })}
    </section>
  );
}
export default function DailyRoute({ trip, ...props }) {
  const groups = groupDays(trip);
  const [includeNotes, setIncludeNotes] = useState(false);
  return (
    <>
      <div className="space-y-8">
        {groups.map(([date, stops]) => (
          <Day key={date} {...props} trip={trip} date={date} stops={stops} />
        ))}
        <p className="text-xs leading-relaxed text-on-surface-variant">
          Distances are straight lines. Travel estimates assume local traffic at
          20 km/h with extra time for detours. Open OSRM or Google Maps for road
          routes. Check hours and closures before visiting.
        </p>
        {trip.activities.some((s) => s.notes) && (
          <label className="flex gap-2 items-center text-sm">
            <input
              type="checkbox"
              checked={includeNotes}
              onChange={(e) => setIncludeNotes(e.target.checked)}
            />
            Include private notes in the printed itinerary
          </label>
        )}
        <button
          type="button"
          className="inline-flex items-center text-sm text-primary font-semibold gap-2 min-h-11"
          onClick={() => window.print()}
        >
          <Printer size={17} /> Print / Save as PDF
        </button>
      </div>
      {createPortal(
        <div className="plan-print">
          <strong>PackGo · Travel plan</strong>
          <h1>{trip.destination}</h1>
          <p>
            {dateKey(trip.startDate)} – {dateKey(trip.endDate)}{" "}
            {trip.planning &&
              " · " +
                trip.planning.travellers +
                (trip.planning.travellers === 1 ? " traveller" : " travellers")}
          </p>
          {trip.planning && (
            <p>
              Estimated group cost {money(estimate(trip).total)}{" "}
              {trip.planning.transport == null && "(excluding return travel)"} ·
              Unknown fees excluded
            </p>
          )}
          {groups.map(([date, stops]) => (
            <section key={date}>
              <h2>{date ? dateLabel(date) : "Flexible date"}</h2>
              {!stops.length && <p>Free day</p>}
              {stops.map((s) => (
                <article key={s._id}>
                  <b>
                    {s.time || "Any time"} · {s.name}
                  </b>{" "}
                  {s.duration > 0 && " · " + s.duration + " min"}{" "}
                  {s.fee != null && " · " + money(s.fee) + " each"}
                  <p>{s.location}</p>
                  {includeNotes && s.notes && <p>{s.notes}</p>}
                  {closedOn(s.weeklyOff, s.date) && <p>Check weekly closure</p>}
                </article>
              ))}
            </section>
          ))}
          <p>Check fees, opening hours and road conditions before travel.</p>
        </div>,
        document.body,
      )}
    </>
  );
}
