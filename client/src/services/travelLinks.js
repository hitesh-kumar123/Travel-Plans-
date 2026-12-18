import { dateKey, point, today } from "./planner.js";

function validDate(value) {
  const date = dateKey(value);
  const ms = Date.parse(date);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === date
    ? date
    : "";
}

// Only send explicit search fields to providers. Never serialize the trip itself.
export function travelLinks(trip, now = today()) {
  const city = (trip.destinationCity || trip.destination || "").trim();
  const origin = trip.planning?.origin?.trim();
  const start = validDate(trip.startDate);
  const end = validDate(trip.endDate);
  const depart = start >= now ? start : "";
  const returning = depart && end > depart ? end : "";
  const count = Number(trip.planning?.travellers);
  const hotels = new URL("https://www.booking.com/searchresults.html");
  const flights = new URL("https://www.google.com/travel/flights");
  if (city) {
    hotels.searchParams.set("ss", city);
    if (Number.isInteger(count) && count > 0) {
      hotels.searchParams.set("group_adults", count);
      hotels.searchParams.set("no_rooms", Math.ceil(count / 2));
    }
    if (returning) {
      hotels.searchParams.set("checkin", depart);
      hotels.searchParams.set("checkout", returning);
    }
    const query = [
      "Flights",
      origin && "from " + origin,
      "to " + city,
      depart && "on " + depart,
      returning && "returning " + returning,
    ];
    flights.searchParams.set("q", query.filter(Boolean).join(" "));
  }
  return [
    [
      ["Google Flights", flights.href],
      ["IndiGo", "https://www.goindigo.in/"],
      ["Air India", "https://www.airindia.com/"],
    ],
    [
      ["Booking.com", city ? hotels.href : "https://www.booking.com/"],
      ["MakeMyTrip", "https://www.makemytrip.com/hotels/"],
    ],
    [
      ["IRCTC trains", "https://www.irctc.co.in/nget/train-search"],
      ["redBus", "https://www.redbus.in/"],
    ],
  ];
}

export function roadLink(stops) {
  const points = stops.map(point);
  if (points.length < 2 || points.length > 10 || !points.every(Boolean))
    return null;
  const url = new URL("https://map.project-osrm.org/");
  for (const p of points) url.searchParams.append("loc", p.join(","));
  return url.href;
}
