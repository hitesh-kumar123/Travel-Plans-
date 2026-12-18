import { test } from "node:test";
import assert from "node:assert/strict";
import { travelLinks, roadLink } from "../src/services/travelLinks.js";

const plan = {
  destination: "Hawa Mahal",
  destinationCity: "Jaipur",
  planning: { origin: "Delhi & NCR", travellers: 3 },
  startDate: "2030-01-02T00:00:00.000Z",
  endDate: "2030-01-05",
  description: "private",
  user: "private",
  accommodation: { bookingRef: "private" },
  editorToken: "private",
};
test("flight and stay links carry only the intended search data", () => {
  const groups = travelLinks(plan, "2030-01-01");
  const flights = new URL(groups[0][0][1]);
  const stay = new URL(groups[1][0][1]);
  assert.equal(
    flights.searchParams.get("q"),
    "Flights from Delhi & NCR to Jaipur on 2030-01-02 returning 2030-01-05",
  );
  assert.deepEqual(Object.fromEntries(stay.searchParams), {
    ss: "Jaipur",
    group_adults: "3",
    no_rooms: "2",
    checkin: "2030-01-02",
    checkout: "2030-01-05",
  });
  assert.deepEqual(
    groups.flat().map(([, url]) => new URL(url).origin),
    [
      "https://www.google.com",
      "https://www.goindigo.in",
      "https://www.airindia.com",
      "https://www.booking.com",
      "https://www.makemytrip.com",
      "https://www.irctc.co.in",
      "https://www.redbus.in",
    ],
  );
  assert.doesNotMatch(JSON.stringify(groups), /private/);
});
test("day trips skip overnight reservations and old dates stay out of searches", () => {
  const [[[, flight]], [[, stay]]] = travelLinks(
    { ...plan, endDate: plan.startDate },
    "2030-01-01",
  );
  assert.doesNotMatch(flight, /returning/);
  assert.doesNotMatch(stay, /checkin|checkout/);
  assert.doesNotMatch(JSON.stringify(travelLinks(plan, "2031-01-01")), /2030/);
  assert.doesNotMatch(
    JSON.stringify(travelLinks({ destination: "Delhi" })),
    /undefined|null/,
  );
});
test("OSRM links preserve the stop order and omit incomplete routes", () => {
  const stops = [
    { coordinates: { lat: 26.92, lon: 75.82 } },
    { coordinates: { lat: 26.94, lon: 75.84 } },
    { coordinates: { lat: 26.9, lon: 75.8 } },
  ];
  const url = new URL(roadLink(stops));
  assert.equal(url.origin, "https://map.project-osrm.org");
  assert.deepEqual(url.searchParams.getAll("loc"), [
    "26.92,75.82",
    "26.94,75.84",
    "26.9,75.8",
  ]);
  assert.equal(roadLink([stops[0], {}, stops[2]]), null);
  assert.equal(roadLink([stops[0]]), null);
});
