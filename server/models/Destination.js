// models/Destination.js
const mongoose = require("mongoose");
const { placeKey } = require("../utils/destinationCatalog");

const destinationSchema = new mongoose.Schema(
  {
    name: String,
    aliases: [String],
    legacyIds: [mongoose.Schema.Types.ObjectId],
    placeKey: { type: String, unique: true, sparse: true },
    city: String,
    state: String,
    zone: String,
    coordinates: {
      lat: Number,
      lon: Number,
    },
    type: String,
    significance: String,
    rating: Number,
    entrance_fee_inr: Number,
    best_time_to_visit: String,
    time_needed_hrs: Number,
    dslr_allowed: String,
    weekly_off: String,
    establishment_year: String,
    wikidata: String,
    wikipedia: String,
    images: [String],
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, place) {
        if (place.state === "Maharastra") place.state = "Maharashtra";
        return place;
      },
    },
  },
);

destinationSchema.pre("validate", function () {
  this.placeKey = placeKey(this);
});

module.exports = mongoose.model("Destination", destinationSchema);
