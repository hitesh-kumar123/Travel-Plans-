const Destination = require("../models/Destination");
const { trusted } = require("mongoose");
const { normalize } = require("./destinationCatalog");

const exact = (name) =>
  new RegExp("^" + name.replace(/[.*+?^$()|[\]\\]/g, "\\$&") + "$", "i");

function matchDestination({ destination, destinationId }, places) {
  const name = normalize(destination);
  const exactMatches = places.filter((place) =>
    [place.name, ...(place.aliases || [])].some(
      (label) => normalize(label) === name,
    ),
  );
  if (destinationId) {
    return exactMatches.find((place) =>
      [place._id, ...(place.legacyIds || [])].some(
        (id) => String(id) === String(destinationId),
      ),
    );
  }
  if (exactMatches.length)
    return exactMatches.length === 1 ? exactMatches[0] : undefined;
  const inCity = places.filter(
    (place) => normalize(place.city) === name && place.images?.length,
  );
  if (new Set(inCity.map((place) => normalize(place.state))).size === 1)
    return inCity[0];
}

// Resolve photos on read as well so previously saved trips pick up catalogue corrections.
async function refreshTripImages(trips) {
  if (!trips.length) return;
  const names = [
    ...new Set(
      trips.map((trip) => normalize(trip.destination)).filter(Boolean),
    ),
  ].map(exact);
  const places = await Destination.find({
    $or: ["name", "aliases", "city"].map((field) => ({
      [field]: trusted({ $in: names }),
    })),
  })
    .select("name aliases city state images legacyIds")
    .sort({ rating: -1, _id: 1 })
    .lean();

  for (const trip of trips) {
    const place = matchDestination(trip, places);
    trip.images = place?.images || [];
    trip.destinationCity = place?.city;
    if (trip.destinationId) trip.destinationId = place?._id;
  }
}

module.exports = { matchDestination, refreshTripImages };
