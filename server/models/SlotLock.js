const mongoose = require("mongoose");

// One document = "slot N of lot X is taken during 30-min bucket B".
// The unique index is what guarantees no double booking.
const slotLockSchema = new mongoose.Schema({
  parking: { type: mongoose.Schema.Types.ObjectId, ref: "Parking", required: true },
  slotNumber: { type: Number, required: true },
  bucket: { type: Number, required: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
  expireAt: { type: Date, required: true }, // MongoDB auto-deletes old locks (TTL)
});

slotLockSchema.index({ parking: 1, slotNumber: 1, bucket: 1 }, { unique: true });
slotLockSchema.index({ parking: 1, bucket: 1 });
slotLockSchema.index({ booking: 1 });
slotLockSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("SlotLock", slotLockSchema);
