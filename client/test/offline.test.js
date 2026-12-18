import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  makeCopy,
  previousCopy,
  readCopies,
  writeCopy,
  removeCopy,
  syncFields,
} from "../src/services/offlineTrips.js";
import { visitHours, nextSlot } from "../src/services/visitHours.js";
import { suggest, styles } from "../src/services/planner.js";

test("saving the same draft or imported account trip again keeps one offline copy", (t) => {
  const values = new Map();
  globalThis.localStorage = {
    getItem: (k) => values.get(k),
    setItem: (k, v) => values.set(k, v),
  };
  t.after(() => {
    delete globalThis.localStorage;
  });
  const draft = { localKey: "draft1", destination: "Jaipur" };
  writeCopy("guest", makeCopy(draft));
  writeCopy("guest", makeCopy({ ...draft, budget: 5000 }));
  assert.equal(readCopies("guest").length, 1);
  assert.equal(previousCopy("guest", draft).trip.budget, 5000);
  assert.equal(
    previousCopy("guest", { ...draft, localKey: "draft2" }),
    undefined,
  );
  const online = { _id: "remote", destination: "Jaipur" };
  writeCopy("owner", makeCopy(online, draft.localKey));
  const prior = previousCopy("owner", online);
  writeCopy("owner", makeCopy(online, prior.key));
  assert.equal(readCopies("owner").length, 1);
  assert.equal(previousCopy("owner", draft), undefined);
});

test("offline copies isolate accounts, omit credentials and preserve revisions on sync", () => {
  const values = new Map();
  globalThis.localStorage = {
    getItem: (k) => values.get(k),
    setItem: (k, v) => values.set(k, v),
  };
  try {
    const copy = makeCopy({
      _id: "trip",
      __v: 8,
      destination: "Jaipur",
      accommodation: { bookingRef: "secret" },
      shareToken: "secret",
      editorToken: "secret",
      user: "secret",
      activities: [{ name: "Tea", _id: "local" }],
    });
    writeCopy("owner", copy);
    assert.deepEqual(readCopies("guest"), []);
    assert.deepEqual(readCopies("other"), []);
    const stored = readCopies("owner")[0];
    assert.ok(!JSON.stringify(stored).includes("secret"));
    assert.equal(syncFields(stored).revision, 8);
    assert.deepEqual(syncFields(stored).activities, [{ name: "Tea" }]);
    removeCopy("owner", copy.key);
    assert.deepEqual(readCopies("owner"), []);
  } finally {
    delete globalThis.localStorage;
  }
});
test("service worker reopens the app when offline without caching API, editor responses, remote maps or posts", async () => {
  const events = {};
  const cache = {
    addAll: async () => {},
    match: async (key) => (key === "/index.html" ? "offline shell" : null),
  };
  const context = vm.createContext({
    URL,
    release: "packgo-shell-test",
    shell: ["/index.html"],
    caches: { open: async () => cache },
    fetch: async () => {
      throw Error("offline");
    },
    self: {
      location: { origin: "https://local.test" },
      addEventListener: (event, fn) => (events[event] = fn),
    },
  });
  vm.runInContext(
    readFileSync(new URL("../worker.js", import.meta.url), "utf8"),
    context,
  );
  function visit(path, method = "GET", mode = "navigate") {
    let response;
    events.fetch({
      request: { url: new URL(path, "https://local.test").href, method, mode },
      respondWith: (promise) => (response = promise),
    });
    return response;
  }
  assert.equal(await visit("/offline"), "offline shell");
  assert.equal(visit("/api/collaboration/key"), undefined);
  assert.equal(visit("/api/trips/123"), undefined);
  assert.equal(visit("/plan", "POST"), undefined);
  assert.equal(visit("https://tile.openstreetmap.org/1/1/1.png"), undefined);
});
test("listed opening hours constrain day plans, respect split shifts and do not cross cities", () => {
  assert.equal(visitHours({ name: "Jantar Mantar", city: "Delhi" }), undefined);
  assert.equal(
    nextSlot({ name: "Albert Hall Museum", city: "Jaipur" }, 990, 60),
    1140,
  );
  assert.equal(
    nextSlot({ name: "Hawa Mahal", location: "Jaipur, Rajasthan" }, 990, 60),
    null,
  );
  const trip = {
    planning: {
      ...styles.Budget,
      travellers: 2,
      interests: [],
      pace: "Relaxed",
    },
    budget: 20000,
    startDate: "2027-01-01",
    endDate: "2027-01-02",
  };
  const result = suggest(trip, [
    { _id: "1", name: "Taj Mahal", city: "Agra" },
    { _id: "2", name: "Nahargarh Fort", city: "Jaipur" },
  ]);
  assert.equal(result[0].time, "10:00");
  assert.equal(result[1].date, "2027-01-02");
});
