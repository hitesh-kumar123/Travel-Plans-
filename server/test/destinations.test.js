const test = require("node:test");
const assert = require("node:assert/strict");
const {
  catalogIndex,
  placeKey,
  photoKey,
} = require("../utils/destinationCatalog");
const { planSync } = require("../seed");
const { matchDestination } = require("../utils/tripImages");
const {
  cleanCatalog,
  update,
  matchesPlace,
} = require("../../scripts/update_destinations");
const places = require("../data/india_destinations.json");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { createHash } = require("node:crypto");

const [first, second] = places;
const url = first.images[0];
const thumb =
  url.replace("/commons/", "/commons/thumb/") +
  "/960px-" +
  url.split("/").pop();

test("catalogue has distinct places and unique photo identities", () => {
  catalogIndex(places);
  assert.equal(photoKey(thumb), photoKey(url + "?w=800"));
  assert.throws(
    () => catalogIndex([first, { ...second, images: [thumb] }]),
    /Repeated photo/,
  );
  assert.equal(
    placeKey({ ...first, name: "  JANTAR   Mantar " }),
    placeKey(first),
  );
  assert.notEqual(placeKey(first), placeKey({ ...first, city: "Delhi" }));
});

test("all published places have photos and refresh preserves curated matches", () => {
  const photos = require("../../client/src/data/placePhotos.json");
  const hashes = new Set();
  const refreshed = cleanCatalog(places);
  assert.deepEqual(refreshed, places);
  for (const place of refreshed) {
    assert.ok(place.images.length, place.name);
    for (const url of place.images) {
      if (url.startsWith("https://upload.wikimedia.org/")) continue;
      const entry = photos[url];
      assert.ok(entry?.source.startsWith("https://"), place.name);
      const bytes = readFileSync(
        join(__dirname, "../../client/public", entry.file),
      );
      assert.equal(bytes.readUInt16BE(0), 0xffd8);
      const hash = createHash("sha256").update(bytes).digest("hex");
      assert.ok(!hashes.has(hash), place.name);
      hashes.add(hash);
    }
  }
  assert.equal(hashes.size, Object.keys(photos).length);
});

test("cleaning removes ambiguous photos, generic stock and repeated records", () => {
  const rows = cleanCatalog([
    first,
    { ...first, images: ["https://images.unsplash.com/photo-x"] },
    { ...second, images: [thumb] },
  ]);
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.map((row) => row.images),
    [[], []],
  );
});

test("photo lookup rejects unrelated names, wrong locations, maps and ambiguous pages", async () => {
  const page = {
    title: first.name,
    coordinates: [first.coordinates],
    original: { source: url },
  };
  assert.equal(matchesPlace(first, { ...page, title: "Other fort" }), false);
  assert.equal(
    matchesPlace(first, { ...page, coordinates: [{ lat: 51, lon: 0 }] }),
    false,
  );
  assert.equal(
    matchesPlace(first, { ...page, pageprops: { disambiguation: "" } }),
    false,
  );
  const rows = [{ ...first, images: [] }];
  await update(rows, async () => [page, page]);
  await update(rows, async () => [
    { ...page, original: { source: url.replace(/[^/]+$/, "Jaipur_map.jpg") } },
  ]);
  assert.deepEqual(rows[0].images, []);
  await update(rows, async () => [page]);
  assert.deepEqual(rows[0].images, [url]);
});

test("sync is repeatable, preserves unrelated rows, and redirects merged IDs", () => {
  const initial = planSync([]).writes.map((w) => w.insertOne.document);
  assert.equal(planSync(initial).writes.length, 0);
  const alias = { ...second, name: "Wind Palace", _id: "old-id" };
  const extra = { ...first, name: "Local addition", _id: "extra" };
  const plan = planSync([...initial, alias, extra]);
  assert.deepEqual(plan.duplicates, [alias]);
  assert.equal(plan.writes.length, 1);
  const operation = plan.writes[0].updateOne;
  assert.equal(String(operation.filter._id), String(initial[1]._id));
  assert.deepEqual(operation.update.$set.legacyIds, ["old-id"]);
});

test("same names in multiple cities need the selected ID, and unknown trips get no stale image", () => {
  const name = "Wonderla Amusement Park";
  const matches = places
    .filter((p) => p.name === name)
    .map((p, i) => ({ ...p, _id: String(i) }));
  assert.equal(matches.length, 2);
  assert.equal(matchDestination({ destination: name }, matches), undefined);
  assert.equal(
    matchDestination({ destination: name, destinationId: "1" }, matches),
    matches[1],
  );
  assert.equal(
    matchDestination({ destination: "Unknown", destinationId: "0" }, matches),
    undefined,
  );
  assert.equal(
    matchDestination({ destination: "Wind Palace" }, places),
    second,
  );
});
