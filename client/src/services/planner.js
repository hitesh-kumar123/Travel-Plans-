import { visitHours, nextSlot } from "./visitHours.js";
const DAY = 86400000;
export const draftId = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
export function shiftStops(previous, draft) {
  const offset =
    (Date.parse(draft.startDate) - Date.parse(previous.startDate)) / DAY;
  const shifted = previous.activities.map((a) => ({
    ...a,
    date: plusDays(a.date, offset),
  }));
  return shifted.every((a) => a.date <= draft.endDate) ? shifted : null;
}
export const dateKey = (value) => value?.slice(0, 10) || "";
export const plusDays = (date, days) =>
  new Date(Date.parse(dateKey(date)) + days * DAY).toISOString().slice(0, 10);
export const daysIn = (trip) =>
  1 +
  (Date.parse(dateKey(trip.endDate)) - Date.parse(dateKey(trip.startDate))) /
    DAY;
export const today = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export const dateLabel = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
export const money = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const orderStops = (a, b) =>
  dateKey(a.date).localeCompare(dateKey(b.date)) ||
  (a.time || "24:00").localeCompare(b.time || "24:00");
export const cityKey = (city) => {
  const key = city?.trim().toLowerCase() || "";
  return (
    {
      "new delhi": "delhi",
      bangalore: "bengaluru",
      bombay: "mumbai",
      calcutta: "kolkata",
      madras: "chennai",
    }[key] || key
  );
};
export const styles = {
  Budget: { room: 1200, food: 400, local: 350 },
  Comfort: { room: 2600, food: 800, local: 750 },
  Premium: { room: 5500, food: 1500, local: 1600 },
};
const interests = {
  Heritage: /fort|palace|histor|archae|architect|monument|ruins|tomb/i,
  Nature:
    /garden|natur|park|wildlife|forest|waterfall|river|beach|hill|lake|valley|island/i,
  Culture: /museum|art|culture|cultural|market|food|bazaar|gallery/i,
  Spiritual:
    /temple|shrine|mosque|religio|spiritual|church|monastery|gurudwara/i,
  Photography: /viewpoint|sunset|sunrise|palace|scenic|lake|fort|mountain/i,
};
export const themes = Object.keys(interests);
export function closedOn(weeklyOff, date) {
  return Boolean(
    weeklyOff &&
    date &&
    new Date(date)
      .toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })
      .toLowerCase() === weeklyOff.trim().toLowerCase(),
  );
}
export function point(stop) {
  const { lat, lon } = stop?.coordinates || {};
  return Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180 &&
    (lat || lon)
    ? [lat, lon]
    : null;
}
export function kmBetween(a, b) {
  const from = point(a),
    to = point(b);
  if (!from || !to) return null;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((from[0] - to[0]) * rad) / 2) ** 2 +
    Math.cos(from[0] * rad) *
      Math.cos(to[0] * rad) *
      Math.sin(((from[1] - to[1]) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function travelMinutes(km) {
  // Planning buffer only. Straight-line distance with a detour factor and a 20 km/h city speed.
  return km == null || km === 0
    ? 30
    : Math.max(15, Math.ceil((km * 1.4 * 3 + 5) / 5) * 5);
}
export function clock(minute) {
  return (
    String(Math.floor(minute / 60)).padStart(2, "0") +
    ":" +
    String(minute % 60).padStart(2, "0")
  );
}
export function minutes(time) {
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
export function stopFor(place, date, time) {
  return {
    placeId: place._id || place.id,
    name: place.name,
    location: [place.city, place.state].filter(Boolean).join(", "),
    date,
    time,
    duration:
      place.time_needed_hrs > 0
        ? Math.min(1440, Math.round(place.time_needed_hrs * 60))
        : 90,
    fee: place.entrance_fee_inr ?? place.price ?? null,
    weeklyOff: visitHours(place)?.closed || place.weekly_off || "",
    coordinates: point(place) ? place.coordinates : undefined,
  };
}
export function estimate(trip) {
  const { travellers, room, food, local, transport } = trip.planning;
  const days = daysIn(trip);
  const items = {
    "Return travel": Number(transport || 0),
    Stay: room * Math.ceil(travellers / 2) * (days - 1),
    Meals: food * travellers * days,
    "Local travel": local * days,
    Tickets: trip.activities.reduce(
      (sum, stop) => sum + Number(stop.fee || 0) * travellers,
      0,
    ),
  };
  const total = Object.values(items).reduce((a, b) => a + b, 0);
  return {
    items,
    total,
    remaining: trip.budget - total,
    missing: trip.activities.filter((a) => a.fee == null).length,
  };
}
export function suggest(trip, places, saved = [], focusId) {
  const { travellers, interests: chosen, pace } = trip.planning;
  const days = daysIn(trip);
  const maxStops = { Relaxed: 2, Balanced: 3, Packed: 4 }[pace] || 3;
  const pool = new Map(places.map((place) => [place._id, place]));
  const scheduled = [];
  let allowance = trip.budget - estimate({ ...trip, activities: [] }).total;
  for (let day = 0; day < days && pool.size; day++) {
    const date = plusDays(trip.startDate, day);
    let end = 540,
      previous;
    const target = Math.min(maxStops, Math.ceil(pool.size / (days - day)));
    for (let i = 0; i < target; i++) {
      const options = [];
      for (const p of pool.values()) {
        if (closedOn(visitHours(p)?.closed || p.weekly_off, date)) continue;
        const km = kmBetween(previous, p);
        let start = end + (previous ? travelMinutes(km) : 0);
        if (start >= 750 && start < 810) start = 810;
        if (/evening|sunset/i.test((p.best_time_to_visit || "") + " " + p.name))
          start = Math.max(start, 960);
        const stop = stopFor(p, date, clock(start));
        start = nextSlot(p, start, stop.duration);
        if (start == null) continue;
        stop.time = clock(start);
        const finish = start + stop.duration;
        if (finish > 1140) continue;
        const cost = (stop.fee || 0) * travellers;
        const tags = [p.name, p.type, p.significance].join(" ");
        let score = Number(p.rating || 0) + (p.time_needed_hrs ? 2 : 0);
        if (chosen.some((t) => interests[t]?.test(tags))) score += 7;
        if (saved.includes(p._id)) score += 20;
        if (p._id === focusId) score += 100;
        if (previous) score -= Math.min(km ?? 6, 40) * 1.6;
        if (/morning/i.test(p.best_time_to_visit))
          score += start < 720 ? 2 : -2;
        if (start > end + 180) score -= 4;
        if (trip.budget && cost > Math.max(0, allowance)) score -= 12;
        score -= Math.min(8, cost / 500);
        options.push({ score, stop, finish, cost });
      }
      if (!options.length) break;
      const best = options.sort((a, b) => b.score - a.score)[0];
      scheduled.push(best.stop);
      allowance -= best.cost;
      previous = best.stop;
      end = best.finish;
      pool.delete(best.stop.placeId);
    }
  }
  return scheduled;
}
export function routeLink(stops, city) {
  const names = stops.map((s) =>
    [s.name, s.location || city].filter(Boolean).join(", "),
  );
  const params = new URLSearchParams({ api: "1", destination: names.at(-1) });
  if (names.length > 1) params.set("origin", names[0]);
  if (names.length > 2) params.set("waypoints", names.slice(1, -1).join("|"));
  return "https://www.google.com/maps/dir/?" + params;
}

export function groupDays(trip) {
  const groups = new Map();
  const days = daysIn(trip);
  // Older manual journeys can span years. Only render populated dates for those.
  if (days <= 31)
    for (let i = 0; i < days; i++) groups.set(plusDays(trip.startDate, i), []);
  for (const stop of [...trip.activities].sort(orderStops)) {
    const key = dateKey(stop.date);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(stop);
  }
  return Array.from(groups);
}
