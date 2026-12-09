const mongoose = require("mongoose");

const auditSchema = new mongoose.Schema({
  at: { type: Date, default: Date.now },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  actorEmail: String,
  action: { type: String, required: true, index: true },
  target: String,
  meta: mongoose.Schema.Types.Mixed,
  ip: String,
});
auditSchema.index({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }); // keep 90 days

module.exports = mongoose.model("AuditLog", auditSchema);
