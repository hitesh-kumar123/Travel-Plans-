const mongoose = require("mongoose");

const TripSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  destination: {
    type: String,
    required: true,
  },
  destinationId: { type: mongoose.Schema.Types.ObjectId, ref: "Destination" },
  destinationCity: String,
  images: [
    {
      type: String,
    },
  ],
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  description: {
    type: String,
  },
  budget: {
    type: Number,
    default: 0,
    min: [0, "Budget cannot be negative"],
  },
  status: {
    type: String,
    enum: ["planned", "ongoing", "completed"],
    default: "planned",
  },
  planning: {
    type: new mongoose.Schema(
      {
        origin: { type: String, maxlength: 120 },
        travellers: {
          type: Number,
          min: 1,
          max: 50,
          required: true,
          validate: Number.isInteger,
        },
        style: { type: String, enum: ["Budget", "Comfort", "Premium"] },
        pace: { type: String, enum: ["Relaxed", "Balanced", "Packed"] },
        interests: [String],
        room: { type: Number, min: 0, required: true },
        food: { type: Number, min: 0, required: true },
        local: { type: Number, min: 0, required: true },
        transport: { type: Number, min: 0 },
      },
      { _id: false },
    ),
  },
  activities: [
    {
      name: String,
      date: Date,
      location: String,
      notes: String,
      time: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
      duration: { type: Number, min: 1, max: 1440 },
      fee: { type: Number, min: 0 },
      placeId: String,
      weeklyOff: String,
      coordinates: {
        lat: { type: Number, min: -90, max: 90 },
        lon: { type: Number, min: -180, max: 180 },
      },
    },
  ],
  accommodation: {
    name: String,
    bookingRef: String,
    checkIn: Date,
    checkOut: Date,
    address: String,
    contactInfo: String,
  },
  transportation: {
    type: { type: String },
    bookingRef: String,
    departureTime: Date,
    arrivalTime: Date,
  },
  editorToken: { type: String, default: null, index: true },
  shareToken: {
    type: String,
    default: null,
  },

  shareEnabled: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

TripSchema.set("optimisticConcurrency", true);
TripSchema.pre("init", function (raw) {
  if (typeof raw.transportation === "string")
    raw.transportation = { type: raw.transportation };
});

// Enforce chronological date ordering constraints
TripSchema.pre("validate", function (next) {
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    this.invalidate("endDate", "End date must be on or after the start date.");
  }

  if (
    this.accommodation &&
    this.accommodation.checkIn &&
    this.accommodation.checkOut &&
    this.accommodation.checkOut < this.accommodation.checkIn
  ) {
    this.invalidate(
      "accommodation.checkOut",
      "Accommodation check-out date must be on or after the check-in date.",
    );
  }

  if (
    this.transportation &&
    this.transportation.departureTime &&
    this.transportation.arrivalTime &&
    this.transportation.arrivalTime < this.transportation.departureTime
  ) {
    this.invalidate(
      "transportation.arrivalTime",
      "Transportation arrival time must be on or after the departure time.",
    );
  }

  next();
});

module.exports = mongoose.model("Trip", TripSchema);
