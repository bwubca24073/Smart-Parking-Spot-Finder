const mongoose = require("mongoose");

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