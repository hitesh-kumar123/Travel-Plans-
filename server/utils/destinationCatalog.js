const normalize = (value) =>
  String(value ?? "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

function placeKey({ name, city, state }) {
  const parts = [name, city, state].map(normalize);
  if (!parts.every(Boolean))
    throw new Error("Missing destination name, city or state");
  return parts.join("|");
}

// Preserve curated sources when refreshing the automatic Commons matches.
const photoHosts = new Set([
  "shop.museumsofindia.org",
  "i.pinimg.com",
  "cdn.s3waas.gov.in",
  "dynamic-media-cdn.tripadvisor.com",
  "www.khaskhabar.com",
]);

function photoKey(url) {
  const parsed = new URL(url);
  if (
    parsed.protocol === "https:" &&
    photoHosts.has(parsed.hostname) &&
    /\.(jpe?g|png|webp)$/i.test(parsed.pathname)
  ) {
    return parsed.hostname + decodeURIComponent(parsed.pathname);
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== "upload.wikimedia.org" ||
    !parsed.pathname.startsWith("/wikipedia/commons/")
  ) {
    throw new Error("Unsupported photo source");
  }
  const parts = parsed.pathname.split("/");
  const title = decodeURIComponent(parts.at(parts.includes("thumb") ? -2 : -1));
  if (!/\.(jpe?g|png|webp)$/i.test(title))
    throw new Error("Unsupported photo format");
  return normalize(title.replaceAll("_", " "));
}

// Only confirmed corrections that also change the city/state need an explicit mapping.
// Other aliases live alongside the canonical names in the catalogue.
const previousKeys = new Map([
  ["kargil war memorial|kargil|ladakh", "kargil war memorial|dras|ladakh"],
  [
    "chitrakoot falls|chitrakoot|madhya pradesh",
    "chitrakote falls|bastar|chhattisgarh",
  ],
  [
    "dalai lama temple|dalhousie|himachal pradesh",
    "dalai lama temple|mcleod ganj|himachal pradesh",
  ],
  ["kirti mandir|porbandar|uttar pradesh", "kirti mandir|porbandar|gujarat"],
  ["rock garden|chandigarh|punjab", "rock garden|chandigarh|chandigarh"],
  ["ellora caves|ajanta|maharashtra", "ellora caves|ellora|maharashtra"],
]);

function catalogIndex(places) {
  const keys = new Map();
  const photos = new Set();
  for (const place of places) {
    const key = placeKey(place);
    for (const name of [place.name, ...(place.aliases || [])]) {
      const aliasKey = placeKey({ ...place, name });
      if (keys.has(aliasKey)) throw new Error("Duplicate place: " + aliasKey);
      keys.set(aliasKey, key);
    }
    for (const url of place.images) {
      const photo = photoKey(url);
      if (photos.has(photo)) throw new Error("Repeated photo: " + photo);
      photos.add(photo);
    }
  }
  for (const [old, current] of previousKeys) {
    if (keys.has(current)) keys.set(old, current);
  }
  return keys;
}

function groupExisting(places, existing) {
  const index = catalogIndex(places);
  const groups = new Map(places.map((place) => [placeKey(place), []]));
  for (const row of existing) {
    if (!row.name || !row.city || !row.state) continue;
    const target = index.get(placeKey(row));
    if (target) groups.get(target).push(row);
  }
  // Keep the original canonical record, then the oldest ID for exact duplicates.
  for (const [key, rows] of groups) {
    rows.sort(
      (a, b) =>
        Number(placeKey(b) === key) - Number(placeKey(a) === key) ||
        String(a._id).localeCompare(String(b._id)),
    );
  }
  return groups;
}

module.exports = { normalize, placeKey, photoKey, catalogIndex, groupExisting };
