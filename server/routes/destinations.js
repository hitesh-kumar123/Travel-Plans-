// routes/destinations.js
const router = require("express").Router();
const Destination = require("../models/Destination");

const escape = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const zoneNames = {
  "North India": "Northern",
  "South India": "Southern",
  "East India": "Eastern",
  "West India": "Western",
  "Central India": "Central",
};

// Get all destinations with optional search, zone, city, state and pagination
router.get("/", async (req, res) => {
  try {
    const { city, state, type, zone, search, page, limit } = req.query;
    let filter = {};

    if (city) filter.city = new RegExp(escape(city), "i");
    if (state) filter.state = new RegExp(escape(state), "i");
    if (type) filter.type = type;
    if (zone && zone !== "all" && zone !== "popular") {
      filter.zone = new RegExp(escape(zoneNames[zone] || zone), "i");
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(escape(search.trim()), "i");
      filter.$or = [
        { name: searchRegex },
        { aliases: searchRegex },
        { type: searchRegex },
        { city: searchRegex },
        { state: searchRegex },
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
        Destination.find(filter)
          .sort({ _id: 1 })
          .skip(skip)
          .limit(itemsPerPage),
      ]);

      return res.json({
        destinations: data,
        total,
        page: currentPage,
        totalPages: Math.ceil(total / itemsPerPage) || 1,
        limit: itemsPerPage,
      });
    }

    const data = await Destination.find(filter).sort({ _id: 1 });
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
        { state: regex },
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
