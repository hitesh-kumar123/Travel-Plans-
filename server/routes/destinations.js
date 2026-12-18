// routes/destinations.js
const router = require("express").Router();
const Destination = require("../models/Destination");
const { trusted } = require("mongoose");

const escape = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const zoneNames = {
  "North India": "Northern",
  "North East India": "North Eastern",
  "South India": "Southern",
  "East India": "Eastern",
  "West India": "Western",
  "Central India": "Central",
};

// Search legacy spellings as well as the displayed state name.
const statePattern = (value) =>
  new RegExp(escape(value).replace(/maharash?tra/i, "maharash?tra"), "i");

// Get all destinations with optional search, zone, city, state and pagination
router.get("/", async (req, res) => {
  try {
    const { city, state, type, zone, search, page, limit, tab, ids } =
      req.query;
    const filter = {};
    const popular = zone === "popular" || tab === "popular";
    const order = popular ? { rating: -1, _id: 1 } : { _id: 1 };

    if (popular) filter.rating = trusted({ $gte: 4.7 });
    if (tab === "experiences") {
      filter.significance =
        /^(cultural|artistic|historical|architectural|archaeological|food|market)$/i;
    }
    if (ids !== undefined) {
      const selected = String(ids)
        .split(",")
        .filter((id) => /^[a-f\d]{24}$/i.test(id));
      filter._id = trusted({ $in: selected });
    }

    if (city) filter.city = new RegExp(escape(city), "i");
    if (state) filter.state = statePattern(state);
    if (type) filter.type = type;
    if (zone && zone !== "all" && zone !== "popular") {
      filter.zone = Object.hasOwn(zoneNames, zone)
        ? new RegExp("^" + zoneNames[zone] + "$", "i")
        : new RegExp(escape(zone), "i");
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(escape(search.trim()), "i");
      filter.$or = [
        { name: searchRegex },
        { aliases: searchRegex },
        { type: searchRegex },
        { city: searchRegex },
        { state: statePattern(search.trim()) },
        { zone: searchRegex },
      ];
    }

    // Pagination
    if (page || limit) {
      const currentPage = Math.max(1, parseInt(page, 10) || 1);
      const itemsPerPage = Math.max(1, parseInt(limit, 10) || 8);
      const skip = (currentPage - 1) * itemsPerPage;

      const [total, data] = await Promise.all([
        Destination.countDocuments(filter),
        Destination.find(filter).sort(order).skip(skip).limit(itemsPerPage),
      ]);

      return res.json({
        destinations: data,
        total,
        page: currentPage,
        totalPages: Math.ceil(total / itemsPerPage) || 1,
        limit: itemsPerPage,
      });
    }

    const data = await Destination.find(filter).sort(order);
    res.json(data);
  } catch (err) {
    console.error("Destinations fetch error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Search destinations for autocomplete
router.get("/search", async (req, res) => {
  try {
    const { q } = req.query;
    const trimmedQ = (q || "").trim();
    if (!trimmedQ) {
      return res.json([]);
    }

    // Case-insensitive regex search by name or city
    const regex = new RegExp(escape(trimmedQ), "i");
    const data = await Destination.find({
      $or: [
        { name: regex },
        { aliases: regex },
        { city: regex },
        { state: statePattern(trimmedQ) },
      ],
    })
      .sort({ _id: 1 })
      .limit(10);
    res.json(data);
  } catch (err) {
    console.error("Autocomplete search error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Single destination by ID or Name/Slug
router.get("/:id", async (req, res) => {
  try {
    const idOrSlug = req.params.id;
    let data = null;

    if (idOrSlug.match(/^[0-9a-fA-F]{24}$/)) {
      data = await Destination.findOne({
        $or: [{ _id: idOrSlug }, { legacyIds: idOrSlug }],
      });
    } else {
      // Find by case-insensitive name
      const name = new RegExp("^" + escape(idOrSlug) + "$", "i");
      data = await Destination.findOne({ $or: [{ name }, { aliases: name }] });
    }

    if (!data) return res.status(404).json({ error: "Destination not found" });
    res.json(data);
  } catch (err) {
    console.error("Destination by ID error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
