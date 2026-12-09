const mongoose = require("mongoose");

// Only a SHA-256 hash of the refresh token is stored, never the token itself.
const refreshTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  family: { type: String, required: true, index: true }, // all rotations of one login share a family
  expiresAt: { type: Date, required: true },
  revokedAt: Date,
  userAgent: String,
  ip: String,
  createdAt: { type: Date, default: Date.now },
});
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
