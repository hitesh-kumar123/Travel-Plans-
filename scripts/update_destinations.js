// Refresh missing photos in the local seed file. Use server/seed.js to sync MongoDB.
const fs = require("node:fs");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");
const {
  normalize,
  photoKey,
  placeKey,
  catalogIndex,
} = require("../server/utils/destinationCatalog");
const dataPath = path.resolve(
  __dirname,
  "../server/data/india_destinations.json",
);

function words(value) {
  return normalize(value)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function matchesPlace(place, page) {
  if (
    page.missing ||
    page.pageprops?.disambiguation !== undefined ||
    !page.original
  )
    return false;
  const title = words(page.title);
  const names = [place.name, ...(place.aliases || [])].map(words);
  const locations = [place.city, place.state].map(words);
  const exactTitle = names.some(
    (name) =>
      title === name ||
      locations.some((location) => title === name + " " + location),
  );
  if (!exactTitle) return false;

  const coord = page.coordinates?.[0];
  const local = place.coordinates;
  if (coord && local) {
    const km =
      Math.hypot(
        coord.lat - local.lat,
        (coord.lon - local.lon) * Math.cos((local.lat * Math.PI) / 180),
      ) * 111;
    if (km > 10) return false;
    if (km < 2) return true;
  }
  const context = " " + words(page.title + " " + (page.extract || "")) + " ";
  return locations.every((location) => context.includes(" " + location + " "));
}

async function articlePhotos(places) {
  const titles = places.flatMap((place) => [
    place.name,
    place.name + ", " + place.city,
    place.name + " (" + place.city + ")",
  ]);
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: 2,
    redirects: 1,
    titles: titles.join("|"),
    prop: "pageimages|coordinates|extracts|pageprops",
    piprop: "original",
    pilimit: 30,
    colimit: 30,
    exintro: 1,
    explaintext: 1,
    exlimit: 20,
  });
  const response = await fetch("https://en.wikipedia.org/w/api.php?" + params, {
    headers: { "User-Agent": "PackGoDestinationUpdater/1.0" },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw new Error("Wikipedia lookup failed (" + response.status + ")");
  const data = await response.json();
  if (!data.query?.pages)
    throw new Error(data.error?.code || "No response from Wikipedia");
  return data.query.pages;
}

function cleanCatalog(rows) {
  const places = new Map();
  const owners = new Map();
  for (const row of rows) {
    const key = placeKey(row);
    if (!places.has(key)) places.set(key, { ...row, images: [] });
    const place = places.get(key);
    for (const url of row.images || []) {
      let photo;
      try {
        photo = photoKey(url);
      } catch {
        continue;
      }
      if (owners.has(photo)) {
        // A shared URL cannot tell us which place it depicts. Recheck both.
        const owner = owners.get(photo);
        if (owner !== place)
          owner.images = owner.images.filter((img) => photoKey(img) !== photo);
        continue;
      }
      owners.set(photo, place);
      place.images.push(url);
    }
  }
  return [...places.values()];
}

async function update(places, lookup = articlePhotos) {
  const used = new Set(places.flatMap((place) => place.images.map(photoKey)));
  const missing = places.filter((place) => !place.images.length);
  for (let i = 0; i < missing.length; i += 6) {
    if (i) await delay(3000);
    const batch = missing.slice(i, i + 6);
    const pages = await lookup(batch);
    for (const place of batch) {
      const candidates = pages.filter((page) => matchesPlace(place, page));
      if (candidates.length !== 1) continue;
      const url = candidates[0].original.source.split("?")[0];
      let photo;
      try {
        photo = photoKey(url);
      } catch {
        continue;
      }
      if (
        used.has(photo) ||
        /\b(logo|map|flag|coat of arms|locator)\b/i.test(photo)
      )
        continue;
      used.add(photo);
      place.images = [url];
      console.log("Matched", place.name, place.city, photo);
    }
  }
  catalogIndex(places);
}

async function main() {
  const places = cleanCatalog(JSON.parse(fs.readFileSync(dataPath, "utf8")));
  await update(places);
  const missing = places.filter((place) => !place.images.length);
  console.log(
    places.length,
    "places,",
    missing.length,
    "without a confirmed photo",
  );
  for (const place of missing) console.log(place.name, place.city);
  if (!process.argv.includes("--dry-run")) {
    const tmp = dataPath + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(places, null, 2) + "\n");
    fs.renameSync(tmp, dataPath);
  }
}

if (require.main === module)
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
module.exports = { cleanCatalog, matchesPlace, update };
