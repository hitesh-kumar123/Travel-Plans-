const crypto = require("crypto");
const { trusted } = require("mongoose");
const DAY = 86400000;
const todayInIndia = () =>
  Date.parse(new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10));
const Trip = require("../models/Trip");
const { refreshTripImages } = require("../utils/tripImages");
const Expense = require("../models/Expense");
const PackingList = require("../models/PackingList");

function outsideTrip(trip) {
  return trip.activities?.some(
    (a) =>
      a.date &&
      (a.date < trip.startDate ||
        a.date.getTime() >= trip.endDate.getTime() + DAY),
  );
}
// Create new trip
exports.createTrip = async (req, res) => {
  try {
    const {
      destination,
      startDate,
      endDate,
      description,
      budget,
      status,
      activities,
      accommodation,
      transportation,
    } = req.body;

    if (
      startDate &&
      (status === undefined || status === "planned") &&
      new Date(startDate).getTime() < todayInIndia()
    ) {
      return res
        .status(400)
        .json({ msg: "Trip start date cannot be in the past" });
    }

    if (budget !== undefined && budget < 0) {
      return res.status(400).json({ msg: "Budget cannot be negative" });
    }

    const newTrip = new Trip({
      user: req.user.id,
      destination,
      destinationId: req.body.destinationId,
      planning: req.body.planning,
      startDate,
      endDate,
      description,
      budget: budget || 0,
      status: status || "planned",
      activities,
      accommodation,
      transportation,
    });

    await newTrip.validate();
    if (outsideTrip(newTrip))
      return res
        .status(400)
        .json({ msg: "Keep all activity dates within the trip dates." });
    await refreshTripImages([newTrip]);
    const trip = await newTrip.save();
    res.json(trip);
  } catch (err) {
    if (err.name === "VersionError")
      return res
        .status(409)
        .json({ msg: "This trip changed. Refresh before saving." });
    if (err.name === "ValidationError")
      return res.status(400).json({
        msg: Object.values(err.errors)
          .map((e) => e.message)
          .join(" "),
      });
    console.error(err.message);
    res.status(500).send("Server error");
  }
};

// Get all trips for a user
exports.getUserTrips = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const [trips, total] = await Promise.all([
      Trip.find({ user: req.user.id })
        .sort({ startDate: -1, _id: 1 })
        .skip(skip)
        .limit(limit),
      Trip.countDocuments({ user: req.user.id }),
    ]);

    await refreshTripImages(trips);
    const totalPages = Math.ceil(total / limit);

    res.json({
      data: trips,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    if (err.name === "VersionError")
      return res
        .status(409)
        .json({ msg: "This trip changed. Refresh before saving." });
    console.error(err.message);
    res.status(500).send("Server error");
  }
};

// Get a specific trip
exports.getTrip = async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user.id });

    if (!trip) {
      return res.status(403).json({ message: "Access denied" });
    }

    await refreshTripImages([trip]);
    res.json(trip);
  } catch (err) {
    if (err.name === "VersionError")
      return res
        .status(409)
        .json({ msg: "This trip changed. Refresh before saving." });
    if (err.name === "ValidationError")
      return res.status(400).json({
        msg: Object.values(err.errors)
          .map((e) => e.message)
          .join(" "),
      });
    console.error(err.message);
    if (err.kind === "ObjectId") {
      return res.status(403).json({ message: "Access denied" });
    }
    res.status(500).send("Server error");
  }
};

// Update a trip
exports.updateTrip = async (req, res) => {
  try {
    let trip = await Trip.findOne({ _id: req.params.id, user: req.user.id });

    if (!trip) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (req.body.budget !== undefined && req.body.budget < 0) {
      return res.status(400).json({ msg: "Budget cannot be negative" });
    }

    if (
      (req.body.revision !== undefined ||
        (trip.editorToken && req.body.activities !== undefined)) &&
      req.body.revision !== trip.__v
    )
      return res.status(409).json({
        msg: "This trip changed. Reload to review the latest itinerary.",
      });
    const allowedFields = [
      "destination",
      "startDate",
      "endDate",
      "description",
      "budget",
      "status",
      "activities",
      "planning",
      "accommodation",
      "transportation",
    ];

    const updateData = { updatedAt: Date.now() };
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    if (
      req.body.destinationId !== undefined ||
      (updateData.destination !== undefined &&
        updateData.destination !== trip.destination)
    ) {
      updateData.destinationId = req.body.destinationId;
    }
    trip.set(updateData);
    await trip.validate();
    const changedDates =
      trip.isModified("startDate") || trip.isModified("endDate");
    if ((changedDates || updateData.activities) && outsideTrip(trip))
      return res
        .status(400)
        .json({ msg: "Keep all activity dates within the trip dates." });
    if (
      changedDates &&
      (await Expense.exists({
        trip: trip._id,
        $or: [
          { date: trusted({ $lt: trip.startDate }) },
          { date: trusted({ $gte: new Date(trip.endDate.getTime() + DAY) }) },
        ],
      }))
    )
      return res
        .status(400)
        .json({ msg: "These dates would exclude a recorded expense." });
    await refreshTripImages([trip]);
    await trip.save();

    res.json(trip);
  } catch (err) {
    if (err.name === "VersionError")
      return res
        .status(409)
        .json({ msg: "This trip changed. Refresh before saving." });
    if (err.name === "ValidationError")
      return res.status(400).json({
        msg: Object.values(err.errors)
          .map((e) => e.message)
          .join(" "),
      });
    console.error(err.message);
    if (err.kind === "ObjectId") {
      return res.status(403).json({ message: "Access denied" });
    }
    res.status(500).send("Server error");
  }
};

// Delete a trip
exports.deleteTrip = async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user.id });

    if (!trip) {
      return res.status(403).json({ message: "Access denied" });
    }

    // Also delete all expenses and the packing list for this trip
    await Expense.deleteMany({ trip: req.params.id });
    await PackingList.deleteOne({ trip: req.params.id });
    await trip.deleteOne();
    res.json({ msg: "Trip removed" });
  } catch (err) {
    if (err.name === "VersionError")
      return res
        .status(409)
        .json({ msg: "This trip changed. Refresh before saving." });
    console.error(err.message);
    if (err.kind === "ObjectId") {
      return res.status(403).json({ message: "Access denied" });
    }
    res.status(500).send("Server error");
  }
};
// Generate shareable link for a trip
exports.shareTrip = async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user.id });
    if (!trip) return res.status(403).json({ message: "Access denied" });

    const token =
      (trip.shareEnabled && trip.shareToken) ||
      crypto.randomBytes(20).toString("hex");
    trip.shareToken = token;
    trip.shareEnabled = true;
    await trip.save();

    res.json({ shareToken: token });
  } catch (err) {
    if (err.name === "VersionError")
      return res
        .status(409)
        .json({ msg: "This trip changed. Refresh before saving." });
    console.error(err.message);
    if (err.kind === "ObjectId") {
      return res.status(403).json({ message: "Access denied" });
    }
    res.status(500).send("Server error");
  }
};

// View shared trip (public, no auth needed)
exports.getSharedTrip = async (req, res) => {
  try {
    const trip = await Trip.findOne({ shareToken: req.params.token });
    if (!trip || !trip.shareEnabled)
      return res.status(404).json({ msg: "Shared trip not found or disabled" });

    await refreshTripImages([trip]);
    const {
      destination,
      destinationCity,
      images,
      startDate,
      endDate,
      status,
      activities,
    } = trip;
    res.json({
      destination,
      destinationCity,
      images,
      startDate,
      endDate,
      status,
      activities: activities
        .map(({ name, date, location, time, duration }) => ({
          name,
          date,
          location,
          time,
          duration,
        }))
        .sort(
          (a, b) =>
            a.date - b.date ||
            (a.time || "24:00").localeCompare(b.time || "24:00"),
        ),
    });
  } catch (err) {
    if (err.name === "VersionError")
      return res
        .status(409)
        .json({ msg: "This trip changed. Refresh before saving." });
    console.error(err.message);
    res.status(500).send("Server error");
  }
};

// Enable/Disable trip sharing
exports.toggleTripSharing = async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, user: req.user.id });

    if (!trip) {
      return res.status(403).json({ message: "Access denied" });
    }

    trip.shareEnabled =
      typeof req.body?.enabled === "boolean"
        ? req.body.enabled
        : !trip.shareEnabled;
    if (!trip.shareEnabled) trip.shareToken = null;
    else if (!trip.shareToken)
      trip.shareToken = crypto.randomBytes(20).toString("hex");

    await trip.save();

    res.json({
      revision: trip.__v,
      shareEnabled: trip.shareEnabled,
      shareToken: trip.shareToken,
    });
  } catch (err) {
    if (err.name === "VersionError")
      return res
        .status(409)
        .json({ msg: "This trip changed. Refresh before saving." });
    console.error(err.message);
    if (err.kind === "ObjectId") {
      return res.status(403).json({ message: "Access denied" });
    }
    res.status(500).send("Server error");
  }
};
