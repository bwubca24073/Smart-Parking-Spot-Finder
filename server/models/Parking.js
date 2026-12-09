const mongoose = require("mongoose");

<<<<<<< HEAD
const parkingSchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
  },

  address: {
    type: String,
    required: true,
  },

  price: {
    type: Number,
    required: true,
  },

  totalSlots: {
    type: Number,
    required: true,
  },

  availableSlots: {
    type: Number,
    required: true,
  },

  latitude: Number,

  longitude: Number,

  image: String,

});

module.exports = mongoose.model("Parking", parkingSchema);
=======
const parkingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    address: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    pricePerHour: { type: Number, required: true, min: 0, max: 10000 },
    totalSlots: { type: Number, required: true, min: 1, max: 2000 },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    image: { type: String, default: "" },

    // Safety & facilities -> drives the 0-100 safety score
    amenities: {
      cctv: { type: Boolean, default: false },
      guard: { type: Boolean, default: false },
      lighting: { type: Boolean, default: false },
      barrier: { type: Boolean, default: false }, // boom barrier / controlled entry
      covered: { type: Boolean, default: false },
      evCharging: { type: Boolean, default: false },
      disabledAccess: { type: Boolean, default: false },
    },
    safetyScore: { type: Number, default: 0 },

    // Live IoT data (ultrasonic / camera sensors report how many bays are physically occupied)
    sensorOccupied: { type: Number, default: 0, min: 0 },
    lastSensorUpdate: Date,

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

parkingSchema.statics.computeSafety = (a = {}) =>
  (a.cctv ? 30 : 0) + (a.guard ? 30 : 0) + (a.lighting ? 25 : 0) + (a.barrier ? 15 : 0);

parkingSchema.pre("validate", function () {
  this.safetyScore = this.constructor.computeSafety(this.amenities);
});

parkingSchema.index({ isActive: 1 });

module.exports = mongoose.model("Parking", parkingSchema);
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
