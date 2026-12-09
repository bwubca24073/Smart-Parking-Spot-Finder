const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
<<<<<<< HEAD
    name: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
=======
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    failedLogins: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    lastLoginAt: Date,
    passwordChangedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
