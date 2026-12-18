const router = require("express").Router();
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Parking = require("../models/Parking");
const SlotLock = require("../models/SlotLock");
const { env } = require("../config/env");
const { validate, objectId, z } = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { quote, refundFor, VEHICLE_TYPES } = require("../lib/pricing");
const { bucketOf, bucketsForRange, isAligned } = require("../lib/buckets");
const { takenSlots } = require("../lib/availability");
const { broadcastLot } = require("../lib/live");
const { audit } = require("../lib/audit");
const { bad, notFound, forbidden, conflict } = require("../lib/errors");

const MAX_ACTIVE_PER_USER = 5;
const MAX_DAYS_AHEAD = 7;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to avoid typing mistakes at the gate
const makeCode = () => Array.from(crypto.randomBytes(8), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
const ticketToken = (booking) => jwt.sign({ type: "parking_ticket", sub: String(booking._id), code: booking.code }, env.JWT_SECRET, { expiresIn: "30d" });
const withTicket = (booking) => { const out = booking.toObject ? booking.toObject() : booking; return { ...out, ticketToken: ticketToken(out) }; };

const isDup = (e) => e?.code === 11000 || e?.writeErrors?.some?.((w) => w.code === 11000);

const createBody = z.object({
  parkingId: objectId,
  slotNumber: z.number().int().min(1).max(2000).optional(),
  startTime: z.coerce.number().int(), // epoch ms, must sit on a :00/:30 boundary
  durationMinutes: z.number().int().min(30).max(1440).refine((m) => m % 30 === 0, "Duration must be a multiple of 30 minutes"),
  vehicleNumber: z
    .string().trim().toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9 -]{3,14}$/, "Enter a valid vehicle number (e.g. WB 02 AB 1234)")
    .transform((v) => v.replace(/[\s-]+/g, "")),
  vehicleType: z.enum(VEHICLE_TYPES).default("car"),
  paymentMethod: z.enum(["upi", "card", "pay_at_venue"]).default("upi"),
});

// ───────────── Create ─────────────
router.post("/", authenticate, validate({ body: createBody }), async (req, res) => {
  const b = req.valid.body;
  const now = Date.now();
  const startMs = b.startTime;
  const endMs = startMs + b.durationMinutes * 60000;

  if (!isAligned(startMs)) throw bad("Start time must be on the hour or half hour");
  if (bucketOf(startMs) < bucketOf(now)) throw bad("Start time is in the past");
  if (startMs > now + MAX_DAYS_AHEAD * 86400000) throw bad(`You can book at most ${MAX_DAYS_AHEAD} days ahead`);

  const parking = await Parking.findOne({ _id: b.parkingId, isActive: true });
  if (!parking) throw notFound("Parking lot not found");

  const activeCount = await Booking.countDocuments({
    user: req.user.id, status: { $in: ["Confirmed", "CheckedIn"] }, endTime: { $gt: new Date(now) },
  });
  if (activeCount >= MAX_ACTIVE_PER_USER) throw conflict(`You already have ${MAX_ACTIVE_PER_USER} active bookings`);

  // one vehicle can't be in two places at once
  const clash = await Booking.exists({
    vehicleNumber: b.vehicleNumber, status: { $in: ["Confirmed", "CheckedIn"] },
    startTime: { $lt: new Date(endMs) }, endTime: { $gt: new Date(startMs) },
  });
  if (clash) throw conflict("This vehicle already has a booking that overlaps this time");

  const taken = new Set(await takenSlots(parking._id, startMs, endMs));
  if (taken.size >= parking.totalSlots) throw conflict("No slots left for that time. Try another time or lot.");
  if (b.slotNumber && b.slotNumber > parking.totalSlots) throw bad("That slot does not exist at this parking facility");
  if (b.slotNumber && taken.has(b.slotNumber)) throw conflict("That slot was just booked. Please choose another available slot.");

  const q = quote({
    pricePerHour: parking.pricePerHour, startMs, endMs, vehicleType: b.vehicleType,
    occupancyRatio: taken.size / parking.totalSlots, tzOffsetMin: env.TZ_OFFSET_MIN,
  });

  // ── Reserve a slot atomically ──
  // Insert one lock per 30-min bucket. The unique index rejects the insert if someone else
  // grabbed that slot a millisecond earlier; we then roll back and try the next free slot.
  const bookingId = new mongoose.Types.ObjectId();
  const buckets = bucketsForRange(startMs, endMs);
  const expireAt = new Date(endMs + 60 * 60000);
  let assigned = null;
  const candidates = b.slotNumber ? [b.slotNumber] : Array.from({ length: parking.totalSlots }, (_, i) => i + 1);
  for (const slot of candidates) {
    if (assigned) break;
    if (taken.has(slot)) continue;
    try {
      await SlotLock.insertMany(
        buckets.map((bucket) => ({ parking: parking._id, slotNumber: slot, bucket, booking: bookingId, expireAt })),
        { ordered: true }
      );
      assigned = slot;
    } catch (e) {
      await SlotLock.deleteMany({ booking: bookingId });
      if (!isDup(e)) throw e;
    }
  }
  if (!assigned) throw conflict("That time was just taken by someone else. Please pick another time.");

  let booking;
  try {
    booking = await Booking.create({
      _id: bookingId,
      code: makeCode(),
      user: req.user.id, parking: parking._id, slotNumber: assigned,
      startTime: new Date(startMs), endTime: new Date(endMs),
      vehicleNumber: b.vehicleNumber, vehicleType: b.vehicleType,
      pricing: { baseRate: parking.pricePerHour, vehicleMultiplier: q.vehicleMultiplier, demandMultiplier: q.demandMultiplier },
      totalPrice: q.total,
      paymentMethod: b.paymentMethod,
      paymentStatus: b.paymentMethod === "pay_at_venue" || env.NODE_ENV !== "test" ? "pending" : "paid",
    });
  } catch (e) {
    await SlotLock.deleteMany({ booking: bookingId }); // never leave orphan locks
    throw e;
  }

  audit(req, "booking.create", { target: String(booking._id), meta: { parking: parking.name, slot: assigned, total: q.total } });
  broadcastLot(parking._id);
  res.status(201).json(withTicket(await booking.populate("parking", "name address latitude longitude")));
});

// ───────────── Mine ─────────────
router.get(
  "/my",
  authenticate,
  validate({ query: z.object({ scope: z.enum(["upcoming", "past", "all"]).default("all") }) }),
  async (req, res) => {
    const f = { user: req.user.id };
    if (req.valid.query.scope === "upcoming") f.status = { $in: ["Confirmed", "CheckedIn"] };
    if (req.valid.query.scope === "past") f.status = { $in: ["Completed", "Cancelled", "NoShow"] };
    const list = await Booking.find(f).populate("parking", "name address latitude longitude pricePerHour").sort({ startTime: -1 }).limit(200);
    res.json(list.map(withTicket));
  }
);

router.get("/:id", authenticate, validate({ params: z.object({ id: objectId }) }), async (req, res) => {
  const bk = await Booking.findById(req.valid.params.id).populate("parking", "name address latitude longitude");
  if (!bk) throw notFound("Booking not found");
  if (String(bk.user) !== req.user.id && req.user.role !== "admin") throw forbidden(); // can't read other people's tickets
  res.json(withTicket(bk));
});

// ───────────── Cancel (owner or admin) ─────────────
router.put("/:id/cancel", authenticate, validate({ params: z.object({ id: objectId }) }), async (req, res) => {
  const bk = await Booking.findById(req.valid.params.id);
  if (!bk) throw notFound("Booking not found");
  if (String(bk.user) !== req.user.id && req.user.role !== "admin") throw forbidden("You can only cancel your own bookings");
  if (bk.status !== "Confirmed") throw bad(`A ${bk.status} booking can't be cancelled`);

  const refund = bk.paymentStatus === "paid" ? refundFor(bk.totalPrice, bk.startTime.getTime(), Date.now()) : 0;
  bk.status = "Cancelled";
  bk.cancelledAt = new Date();
  bk.refundAmount = refund;
  if (bk.paymentStatus === "paid") bk.paymentStatus = refund === bk.totalPrice ? "refunded" : refund > 0 ? "partially_refunded" : "paid";
  await bk.save();
  await SlotLock.deleteMany({ booking: bk._id }); // frees the slot immediately

  audit(req, "booking.cancel", { target: String(bk._id), meta: { refund } });
  broadcastLot(bk.parking);
  res.json({ success: true, refundAmount: refund, booking: bk });
});

/** Called every minute (and by tests): marks no-shows and releases their slots. */
async function runMaintenance(nowMs = Date.now()) {
  const cutoff = new Date(nowMs - env.NOSHOW_GRACE_MIN * 60000);
  const stale = await Booking.find({ status: "Confirmed", startTime: { $lt: cutoff } }).select("_id parking");
  if (!stale.length) return 0;
  const ids = stale.map((s) => s._id);
  await Booking.updateMany({ _id: { $in: ids }, status: "Confirmed" }, { status: "NoShow" });
  await SlotLock.deleteMany({ booking: { $in: ids }, bucket: { $gte: bucketOf(nowMs) } });
  for (const pid of new Set(stale.map((s) => String(s.parking)))) broadcastLot(pid);
  return stale.length;
}

module.exports = router;
module.exports.runMaintenance = runMaintenance;
module.exports.MAX_ACTIVE_PER_USER = MAX_ACTIVE_PER_USER;
