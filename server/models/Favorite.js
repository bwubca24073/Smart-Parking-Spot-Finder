const mongoose = require("mongoose");

const favoriteSchema = new mongoose.Schema(
  {
<<<<<<< HEAD
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    parking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Parking",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Favorite", favoriteSchema);
=======
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    parking: { type: mongoose.Schema.Types.ObjectId, ref: "Parking", required: true },
  },
  { timestamps: true }
);
favoriteSchema.index({ user: 1, parking: 1 }, { unique: true });

module.exports = mongoose.model("Favorite", favoriteSchema);
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
