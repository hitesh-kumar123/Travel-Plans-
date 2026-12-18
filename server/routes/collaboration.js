const router = require("express").Router();
const { randomBytes } = require("node:crypto");
const Trip = require("../models/Trip");
const auth = require("../middleware/auth");
const Destination = require("../models/Destination");
const { isObjectIdOrHexString, trusted } = require("mongoose");

router.use(auth);
router.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
const conflict = (res) =>
  res.status(409).json({
    msg: "The itinerary changed. Reload the latest version before editing.",
  });
function editorView(trip) {
  const { destination, destinationCity, startDate, endDate } = trip;
  return {
    destination,
    destinationCity,
    startDate,
    endDate,
    revision: trip.__v,
    activities: trip.activities.map(
      ({
        _id,
        name,
        date,
        time,
        duration,
        location,
        placeId,
        weeklyOff,
        coordinates,
      }) => ({
        _id,
        name,
        date,
        time,
        duration,
        location,
        placeId,
        weeklyOff,
        coordinates,
      }),
    ),
  };
}
router.put("/manage/:id", async (req, res, next) => {
  if (
    typeof req.body?.enabled !== "boolean" ||
    !isObjectIdOrHexString(req.params.id)
  )
    return res.status(400).json({ msg: "Select a trip and access level." });
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user.id });
    if (!trip)
      return res.status(404).json({ msg: "Trip or editor link not found." });
    trip.editorToken = req.body.enabled
      ? trip.editorToken || randomBytes(32).toString("hex")
      : null;
    await trip.save();
    res.json({ editorToken: trip.editorToken, revision: trip.__v });
  } catch (err) {
    if (err.name === "VersionError") return conflict(res);
    next(err);
  }
});

router.use("/:token", async (req, res, next) => {
  if (!/^[a-f0-9]{64}$/.test(req.params.token))
    return res.status(404).json({ msg: "Trip or editor link not found." });
  try {
    const trip = await Trip.findOne({ editorToken: req.params.token });
    if (!trip)
      return res
        .status(404)
        .json({ msg: "This editor link is invalid or was disabled." });
    res.locals.trip = trip;
    next();
  } catch (err) {
    next(err);
  }
});
router.get("/:token", (req, res) => res.json(editorView(res.locals.trip)));
router.put("/:token", async (req, res, next) => {
  const { revision, activities } = req.body || {};
  const trip = res.locals.trip;
  if (revision !== trip.__v) return conflict(res);
  if (!Array.isArray(activities) || activities.length > 300)
    return res.status(400).json({ msg: "Supply up to 300 activities." });
  const ids = activities
    .map((a) => a?.placeId)
    .filter((id) => typeof id === "string" && isObjectIdOrHexString(id));
  const catalogue = new Map(
    (
      await Destination.find({ _id: trusted({ $in: ids }) })
        .select("name coordinates weekly_off entrance_fee_inr")
        .lean()
    ).map((p) => [String(p._id), p]),
  );
  const seen = new Set();
  const changes = [];
  for (const item of activities) {
    if (
      !item ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.length > 200 ||
      (item.location != null &&
        (typeof item.location !== "string" || item.location.length > 300)) ||
      typeof item.date !== "string" ||
      !Number.isFinite(Date.parse(item.date)) ||
      new Date(item.date) < trip.startDate ||
      Date.parse(item.date) >= trip.endDate.getTime() + 86400000
    )
      return res
        .status(400)
        .json({ msg: "Check activity names and keep dates within the trip." });
    const existing = isObjectIdOrHexString(item._id)
      ? trip.activities.id(item._id)
      : null;
    if (item._id && (!existing || seen.has(item._id))) return conflict(res);
    if (existing) seen.add(item._id);
    // An editor can change stops, never the owner's notes, actual expenses or reservations.
    const stop = {
      name: item.name.trim(),
      location: item.location,
      date: item.date,
      time: item.time,
      duration: item.duration,
    };
    if (existing)
      Object.assign(stop, {
        _id: existing._id,
        notes: existing.notes,
        fee: existing.fee,
      });
    if (
      existing &&
      existing.name === stop.name &&
      existing.location === stop.location
    ) {
      Object.assign(stop, {
        placeId: existing.placeId,
        coordinates: existing.coordinates,
        weeklyOff: existing.weeklyOff,
      });
    } else if (isObjectIdOrHexString(item.placeId)) {
      const place = catalogue.get(item.placeId);
      if (place?.name === stop.name)
        Object.assign(stop, {
          placeId: item.placeId,
          coordinates: place.coordinates,
          weeklyOff: place.weekly_off,
          fee: place.entrance_fee_inr,
        });
    }
    changes.push(stop);
  }
  if (trip.activities.some((s) => s.notes && !seen.has(String(s._id))))
    return res
      .status(400)
      .json({ msg: "Only the owner can remove stops with private notes." });
  try {
    trip.activities = changes;
    trip.updatedAt = new Date();
    await trip.save();
    res.json(editorView(trip));
  } catch (err) {
    if (err.name === "VersionError") return conflict(res);
    if (err.name === "ValidationError")
      return res
        .status(400)
        .json({ msg: "Check activity times and duration." });
    next(err);
  }
});
module.exports = router;
