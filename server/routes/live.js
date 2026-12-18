const router = require("express").Router();
const axios = require("axios");
const rateLimit = require("express-rate-limit");
const { trusted } = require("mongoose");
const auth = require("../middleware/auth");
const Destination = require("../models/Destination");

// Use a dedicated Freemium account. No fallback calls to metered providers.
const trafficKey = () => process.env.TOMTOM_FREEMIUM_API_KEY?.trim();
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.get("/", (req, res) => res.json({ traffic: Boolean(trafficKey()) }));
router.post(
  "/traffic",
  auth,
  rateLimit({ windowMs: 60000, limit: 15 }),
  async (req, res) => {
    const key = trafficKey();
    if (!key)
      return res
        .status(503)
        .json({ msg: "Use Maps traffic to check the route." });
    const { ids } = req.body || {};
    if (
      !Array.isArray(ids) ||
      ids.length < 2 ||
      ids.length > 10 ||
      !ids.every((id) => typeof id === "string" && /^[a-f0-9]{24}$/.test(id))
    )
      return res.status(400).json({ msg: "Choose two to ten listed places." });

    try {
      const records = await Destination.find({ _id: trusted({ $in: ids }) })
        .select("coordinates")
        .lean();
      const points = ids.map((id) => {
        const { lat, lon } =
          records.find((p) => String(p._id) === id)?.coordinates || {};
        return Number.isFinite(lat) &&
          Number.isFinite(lon) &&
          Math.abs(lat) <= 90 &&
          Math.abs(lon) <= 180 &&
          (lat || lon)
          ? [lon, lat]
          : null;
      });
      if (points.includes(null))
        return res.status(400).json({ msg: "Route coordinates unavailable." });
      const routePlanningLocations = {
        origin: { type: "Point", coordinates: points[0] },
        destination: { type: "Point", coordinates: points.at(-1) },
      };
      if (points.length > 2)
        routePlanningLocations.waypoints = {
          type: "MultiPoint",
          coordinates: points.slice(1, -1),
        };
      const { data } = await axios.post(
        "https://api.tomtom.com/maps/orbis/routing/routes/calculate",
        { routePlanningLocations, traffic: "live" },
        {
          timeout: 9000,
          maxRedirects: 0,
          headers: {
            "TomTom-Api-Key": key,
            "TomTom-Api-Version": "3",
            Attributes: "routes.summary",
          },
        },
      );
      const {
        lengthInMeters: distanceMeters,
        travelDurationInSeconds: seconds,
      } = data.routes?.[0]?.summary || {};
      if (
        !Number.isFinite(seconds) ||
        seconds < 0 ||
        !Number.isFinite(distanceMeters) ||
        distanceMeters < 0
      )
        throw Error();
      res.json({
        distanceMeters,
        minutes: Math.ceil(seconds / 60),
        checkedAt: new Date().toISOString(),
      });
    } catch {
      res.status(502).json({
        msg: "Current drive time is unavailable. Open Maps traffic instead.",
      });
    }
  },
);
module.exports = router;
