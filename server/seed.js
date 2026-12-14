const mongoose = require("mongoose");
const path = require("node:path");
const fs = require("node:fs");
const { isDeepStrictEqual } = require("node:util");
const Destination = require("./models/Destination");
const places = require("./data/india_destinations.json");
const { groupExisting, placeKey } = require("./utils/destinationCatalog");

function planSync(existing) {
  const groups = groupExisting(places, existing);
  const writes = [];
  const duplicates = [];
  let inserted = 0;

  for (const place of places) {
    const key = placeKey(place);
    const [current, ...extras] = groups.get(key);
    if (!current) {
      const doc = new Destination({ ...place, placeKey: key }).toObject({
        versionKey: false,
      });
      const now = new Date();
      writes.push({
        insertOne: { document: { ...doc, createdAt: now, updatedAt: now } },
      });
      inserted++;
      continue;
    }
    duplicates.push(...extras);
    const fields = {
      placeKey: key,
      name: place.name,
      city: place.city,
      state: place.state,
      zone: place.zone,
      aliases: place.aliases || [],
      images: place.images,
      legacyIds: [
        ...(current.legacyIds || []),
        ...extras.flatMap((x) => [x._id, ...(x.legacyIds || [])]),
      ],
    };
    if (place.coordinates) fields.coordinates = place.coordinates;
    if (place.wikidata) fields.wikidata = place.wikidata;
    const update = {};
    const changed = Object.entries(fields).filter(
      ([k, v]) => !isDeepStrictEqual(v, current[k]),
    );
    if (changed.length) update.$set = Object.fromEntries(changed);
    if (
      !place.coordinates &&
      current.coordinates &&
      (Math.abs(current.coordinates.lat - 20.5937) < 0.01 ||
        (key === "city palace|udaipur|rajasthan" &&
          current.coordinates.lat === 26.9262372))
    ) {
      update.$unset = { coordinates: 1 };
    }
    if (Object.keys(update).length) {
      update.$currentDate = { updatedAt: true };
      writes.push({ updateOne: { filter: { _id: current._id }, update } });
    }
  }
  return { writes, duplicates, inserted };
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  require("dotenv").config({
    path: [path.join(__dirname, "../.env"), path.join(__dirname, ".env")],
    quiet: true,
  });
  if (!process.env.MONGO_URI) throw new Error("Missing MONGO_URI");
  await mongoose.connect(process.env.MONGO_URI, {
    autoIndex: false,
    autoCreate: false,
  });
  const collection = Destination.collection;
  const existing = await collection.find({}).toArray();
  const { writes, duplicates, inserted } = planSync(existing);
  console.log({
    dryRun,
    existing: existing.length,
    inserted,
    updated: writes.length - inserted,
    merged: duplicates.map((x) => x.name),
    totalAfterSync: existing.length + inserted - duplicates.length,
    withoutPhoto: places.filter((x) => !x.images.length).map((x) => x.name),
  });
  if (dryRun) return;
  if (existing.length && writes.length) {
    const dir = path.join(__dirname, "../tmp");
    fs.mkdirSync(dir, { recursive: true });
    const backup = path.join(dir, "destinations-" + Date.now() + ".json");
    fs.writeFileSync(backup, mongoose.mongo.BSON.EJSON.stringify(existing), {
      flag: "wx",
    });
    console.log("Backup saved to", backup);
  }

  await Destination.createIndexes();
  if (!writes.length) return;
  if (!duplicates.length) {
    await collection.bulkWrite(writes);
    return;
  }

  // Consolidate IDs and remove only matched duplicates in one atomic transaction.
  await mongoose.connection.transaction(async (session) => {
    const snapshot = await collection.find({}, { session }).toArray();
    const byId = new Map(snapshot.map((row) => [String(row._id), row]));
    if (
      existing.some((row) => !isDeepStrictEqual(row, byId.get(String(row._id))))
    ) {
      throw new Error(
        "Destinations changed during sync, retry with a fresh backup",
      );
    }
    await collection.bulkWrite(writes, { session });
    const result = await collection.deleteMany(
      {
        _id: { $in: duplicates.map((row) => row._id) },
      },
      { session },
    );
    if (result.deletedCount !== duplicates.length)
      throw new Error("Incomplete merge");
  });
}

function run() {
  main()
    .catch((err) => {
      console.error(
        "Destination sync failed",
        err.name,
        err.code || "",
        err.message.replace(/mongodb(\+srv)?:\/\/\S+/g, "[redacted]"),
      );
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
if (require.main === module) run();
module.exports = { planSync, run };
