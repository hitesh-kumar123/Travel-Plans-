const Destination = require("../models/Destination");
const {
  geocodeCity,
  searchPointsOfInterest,
  OpenTripMapError,
} = require("../utils/openTripMapClient");

const VALID_POI_CATEGORIES = [
  "SIGHTS",
  "HISTORICAL",
  "BEACH_PARK",
  "NIGHTLIFE",
  "RESTAURANT",
  "SHOPPING",
];

const CATEGORY_TO_KINDS = {
  SIGHTS: ["view_points", "monuments_and_memorials", "cultural"],
  HISTORICAL: ["historic"],
  BEACH_PARK: ["beaches", "natural"],
  NIGHTLIFE: ["amusements"],
  RESTAURANT: ["foods"],
  SHOPPING: ["shops"],
};

const DEFAULT_KINDS = Array.from(
  new Set(Object.values(CATEGORY_TO_KINDS).flat()),
);

function resolveCategory(kindsString) {
  const kinds = (kindsString || "").split(",");
  const matches = (list) => list.some((k) => kinds.includes(k));

  if (matches(CATEGORY_TO_KINDS.HISTORICAL)) return "HISTORICAL";
  if (matches(CATEGORY_TO_KINDS.BEACH_PARK)) return "BEACH_PARK";
  if (matches(CATEGORY_TO_KINDS.NIGHTLIFE)) return "NIGHTLIFE";
  if (matches(CATEGORY_TO_KINDS.RESTAURANT)) return "RESTAURANT";
  if (matches(CATEGORY_TO_KINDS.SHOPPING)) return "SHOPPING";
  return "SIGHTS";
}

function rateToRank(rate) {
  const HERITAGE_TIERS = { "1h": 70, "2h": 85, "3h": 95, "7d": 100 };
  if (typeof rate === "string" && HERITAGE_TIERS[rate] !== undefined) {
    return HERITAGE_TIERS[rate];
  }
  const numericRate = Number(rate) || 0; // typically 0-3
  return Math.min(100, numericRate * 25);
}

function buildBookingLinks(name, city) {
  const query = encodeURIComponent(`${name} ${city}`.trim());
  return {
    getYourGuide: `https://www.getyourguide.com/s/?q=${query}`,
    viator: `https://www.viator.com/searchResults/all?text=${query}`,
    tripAdvisor: `https://www.tripadvisor.com/Search?q=${query}`,
    googleMaps: `https://www.google.com/maps/search/?api=1&query=${query}`,
  };
}

function hasPlausibleName(name) {
  if (!name || !name.trim()) return false;
  // Reject only genuinely broken data: the Unicode replacement character
  // (mojibake/encoding failures) or control characters. The previous check
  // rejected any name outside the Latin script, which silently dropped
  // legitimate results whenever OpenTripMap only had a place's name in its
  // native script (Devanagari, Tamil, etc.) — very common for destinations
  // across India, the core audience of this app.
  return !/[\uFFFD\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(name);
}

async function externalPlaces(req, res) {
  try {
    const { destination, minPrice, maxPrice, categories } = req.body;

    if (!destination) {
      return res.status(400).json({
        msg: "Please provide a destination to search for places to visit",
      });
    }

    const requestedCategories = Array.isArray(categories)
      ? categories.filter((c) => VALID_POI_CATEGORIES.includes(c))
      : [];

    const kinds =
      requestedCategories.length > 0
        ? Array.from(
            new Set(requestedCategories.flatMap((c) => CATEGORY_TO_KINDS[c])),
          )
        : DEFAULT_KINDS;

    const city = await geocodeCity(destination);
    if (!city || city.latitude === undefined) {
      return res.status(404).json({
        msg: `Could not find a location matching "${destination}"`,
      });
    }

    const rawPois = await searchPointsOfInterest({
      latitude: city.latitude,
      longitude: city.longitude,
      radius: 20,
      kinds,
    });

    let places = rawPois
      .filter((poi) => hasPlausibleName(poi.name))
      .map((poi) => {
        const rank = rateToRank(poi.rate);
        return {
          id: poi.xid,
          name: poi.name,
          city: city.name,
          category: resolveCategory(poi.kinds),
          rank,
          tags: (poi.kinds || "").split(",").filter(Boolean).slice(0, 6),
          coordinates: poi.point,
          price: null,
          currency: "INR",
          bookingLinks: buildBookingLinks(poi.name, city.name),
        };
      });

    if (requestedCategories.length > 0) {
      // Filter by whether the POI's raw kinds overlap any requested
      // category's kind list — not by comparing against the single
      // "primary" category resolveCategory() assigns for display.
      // A POI can legitimately match a requested category (e.g. it was
      // fetched because its kinds include "view_points", part of SIGHTS)
      // while resolveCategory() labels it something else (e.g. BEACH_PARK,
      // because that category happens to take precedence). Filtering on
      // the display label was silently dropping valid results whenever a
      // POI's kinds spanned more than one category.
      const requestedKinds = new Set(
        requestedCategories.flatMap((c) => CATEGORY_TO_KINDS[c]),
      );
      places = places.filter((p) =>
        p.tags.some((tag) => requestedKinds.has(tag)),
      );
    }

    if (minPrice !== undefined && minPrice !== "") {
      places = places.filter(
        (p) => p.price != null && p.price >= Number(minPrice),
      );
    }
    if (maxPrice !== undefined && maxPrice !== "") {
      places = places.filter(
        (p) => p.price != null && p.price <= Number(maxPrice),
      );
    }

    places.sort((a, b) => (b.rank || 0) - (a.rank || 0));

    res.json({ places, source: "OpenTripMap" });
  } catch (err) {
    if (err instanceof OpenTripMapError) return cataloguePlaces(req, res);
    throw err;
  }
}

const placeCategory = (place) => {
  const topic = place.significance + " " + place.type;
  if (/food|restaurant|cafe/i.test(topic)) return "RESTAURANT";
  if (/market|shopping|bazaar/i.test(topic)) return "SHOPPING";
  if (/histor|archaeol|fort|palace|heritage/i.test(topic)) return "HISTORICAL";
  if (
    /environment|botanical|scenic|wildlife|nature|natural|beach|park|lake|hill|waterfall|trekking/i.test(
      topic,
    )
  )
    return "BEACH_PARK";
  return "SIGHTS";
};

async function cataloguePlaces(req, res) {
  const { destination, categories = [], minPrice, maxPrice } = req.body;
  const exact = new RegExp(
    "^" + destination.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$",
    "i",
  );
  const records = await Destination.find({
    $or: [
      { city: exact },
      { state: exact },
      { name: exact },
      { aliases: exact },
    ],
  })
    .sort({ rating: -1, _id: 1 })
    .lean();
  const places = records
    .map((p) => ({
      id: String(p._id),
      state: p.state,
      coordinates: p.coordinates,
      weekly_off: p.weekly_off,
      time_needed_hrs: p.time_needed_hrs,
      name: p.name,
      city: p.city,
      category: placeCategory(p),
      tags: [p.type, p.significance].filter(Boolean),
      images: p.images,
      price: p.entrance_fee_inr ?? null,
      currency: "INR",
      rating: p.rating,
      bookingLinks: buildBookingLinks(p.name, p.city),
      detailUrl: "/destinations/" + p._id,
    }))
    .filter(
      (p) =>
        (!categories.length || categories.includes(p.category)) &&
        (minPrice == null ||
          minPrice === "" ||
          (p.price != null && p.price >= Number(minPrice))) &&
        (maxPrice == null ||
          maxPrice === "" ||
          (p.price != null && p.price <= Number(maxPrice))),
    );
  return res.json({ places, source: "PackGo" });
}

exports.searchPlaces = async (req, res) => {
  const { destination, categories } = req.body;
  if (
    typeof destination !== "string" ||
    !destination.trim() ||
    destination.length > 160 ||
    (categories !== undefined && !Array.isArray(categories))
  )
    return res
      .status(400)
      .json({ msg: "Choose a destination and valid categories." });
  if (!process.env.OPENTRIPMAP_API_KEY) return cataloguePlaces(req, res);
  return externalPlaces(req, res);
};
