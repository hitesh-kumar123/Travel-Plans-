import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  suggest,
  styles,
  estimate,
  closedOn,
  kmBetween,
  minutes,
  travelMinutes,
  routeLink,
  orderStops,
  daysIn,
  groupDays,
  shiftStops,
  cityKey,
} from "../src/services/planner.js";
const trip = {
  startDate: "2027-01-01",
  endDate: "2027-01-03",
  budget: 10000,
  planning: {
    ...styles.Budget,
    travellers: 2,
    transport: 2000,
    interests: ["Heritage"],
    pace: "Balanced",
  },
};
const places = JSON.parse(
  readFileSync(
    new URL("../../server/data/india_destinations.json", import.meta.url),
  ),
).map((p, i) => ({ ...p, _id: String(i) }));
test("three days in Jaipur prioritize selected and saved stops with travel buffers", () => {
  const jaipur = places.filter((p) => p.city === "Jaipur");
  const focus = jaipur.find((p) => p.name === "Hawa Mahal")._id;
  const saved = jaipur.find((p) => p.name === "Jantar Mantar")._id;
  const result = suggest(trip, jaipur, [saved], focus);
  assert.equal(result[0].placeId, focus);
  assert.ok(result.some((s) => s.placeId === saved));
  assert.equal(new Set(result.map((s) => s.date)).size, 3);
  assert.equal(result.length, new Set(result.map((s) => s.placeId)).size);
  assert.deepEqual([...result].sort(orderStops), result);
  for (const [i, s] of result.entries()) {
    const prev = result[i - 1];
    if (s.date === prev?.date)
      assert.ok(
        minutes(s.time) >=
          minutes(prev.time) +
            prev.duration +
            travelMinutes(kmBetween(prev, s)),
      );
  }
});
test("a closed attraction moves to the next day, unavailable places are never fabricated", () => {
  const list = suggest(trip, [
    { _id: "1", name: "Palace", weekly_off: "Friday", time_needed_hrs: 2 },
  ]);
  assert.equal(list.length, 1);
  assert.equal(list[0].date, "2027-01-02");
  assert.equal(list[0].fee, null);
  assert.deepEqual(suggest(trip, []), []);
  assert.deepEqual(
    groupDays({ ...trip, activities: list }).map(([day, stops]) => [
      day,
      stops.length,
    ]),
    [
      ["2027-01-01", 0],
      ["2027-01-02", 1],
      ["2027-01-03", 0],
    ],
  );
  assert.equal(cityKey(" Bengaluru "), cityKey("Bangalore"));
});
test("budget accounts for shared rooms, per-person fees, overnight stays and unknown costs", () => {
  const result = estimate({
    ...trip,
    activities: [{ fee: 100 }, { fee: null }],
  });
  assert.deepEqual(result.items, {
    "Return travel": 2000,
    Stay: 2400,
    Meals: 2400,
    "Local travel": 1050,
    Tickets: 200,
  });
  assert.equal(result.remaining, 1950);
  assert.equal(result.missing, 1);
  assert.equal(
    estimate({
      ...trip,
      planning: { ...trip.planning, travellers: 3 },
      activities: [],
    }).items.Stay,
    4800,
  );
  assert.equal(
    estimate({ ...trip, endDate: trip.startDate, activities: [] }).items.Stay,
    0,
  );
});
test("routes encode stop names in visit order without exposing private notes", () => {
  const url = new URL(
    routeLink(
      [{ name: "A & B", notes: "secret" }, { name: "C" }, { name: "D" }],
      "Delhi",
    ),
  );
  assert.equal(url.searchParams.get("origin"), "A & B, Delhi");
  assert.equal(url.searchParams.get("waypoints"), "C, Delhi");
  assert.equal(url.searchParams.get("destination"), "D, Delhi");
  assert.ok(!url.href.includes("secret"));
});
test("every catalogue city handles sparse data and a month boundary", () => {
  const plan = { ...trip, startDate: "2028-02-28", endDate: "2028-03-01" };
  assert.equal(daysIn(plan), 3);
  for (const city of new Set(places.map((p) => p.city))) {
    const stops = suggest(
      plan,
      places.filter((p) => p.city === city),
    );
    assert.ok(stops.length > 0, city);
    for (const s of stops) {
      assert.ok(!closedOn(s.weeklyOff, s.date));
      assert.ok(s.date >= plan.startDate && s.date <= plan.endDate);
      assert.ok(minutes(s.time) + s.duration <= 1140);
    }
  }
});

test("changing draft dates keeps edits and rejects losing a scheduled stop", () => {
  const existing = {
    ...trip,
    activities: [
      { name: "Walk", date: "2027-01-03", time: "09:30", notes: "Take water" },
    ],
  };
  assert.deepEqual(
    shiftStops(existing, { startDate: "2027-02-01", endDate: "2027-02-03" }),
    [{ ...existing.activities[0], date: "2027-02-03" }],
  );
  assert.equal(
    shiftStops(existing, { startDate: "2027-02-01", endDate: "2027-02-02" }),
    null,
  );
});
