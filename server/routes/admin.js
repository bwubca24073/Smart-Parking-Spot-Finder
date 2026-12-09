const router = require("express").Router();
const Booking = require("../models/Booking");
const SlotLock = require("../models/SlotLock");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { validate, z } = require("../middleware/validate");
const { authenticate, requireRole } = require("../middleware/auth");
const { overstayFee } = require("../lib/pricing");
const { bucketOf, BUCKET_MS } = require("../lib/buckets");
const { broadcastLot } = require("../lib/live");
const { audit } = require("../lib/audit");
const { bad, notFound } = require("../lib/errors");

router.use(authenticate, requireRole("admin"));

const codeBody = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{8}$/, "Booking codes are 8 characters") });
const populateLot = ["parking", "name address pricePerHour"];

// Gate attendant scans / types the ticket code
router.post("/bookings/check-in", validate({ body: codeBody }), async (req, res) => {
  const bk = await Booking.findOne({ code: req.valid.body.code }).populate(...populateLot);
  if (!bk) throw notFound("No booking with that code");
  if (bk.status === "CheckedIn") throw bad("Already checked in");
  if (bk.status !== "Confirmed") throw bad(`This booking is ${bk.status} and can't be checked in`);
  const now = Date.now();
  if (now < bk.startTime.getTime() - BUCKET_MS) throw bad("Too early: check-in opens 30 minutes before the start time");
  if (now >= bk.endTime.getTime()) throw bad("This booking has already ended");
  bk.status = "CheckedIn";
  bk.checkInAt = new Date(now);
  await bk.save();
  audit(req, "booking.check_in", { target: String(bk._id), meta: { code: bk.code, slot: bk.slotNumber } });
  broadcastLot(bk.parking._id);
  res.json(bk);
});

router.post("/bookings/check-out", validate({ body: codeBody }), async (req, res) => {
  const bk = await Booking.findOne({ code: req.valid.body.code }).populate(...populateLot);
  if (!bk) throw notFound("No booking with that code");
  if (bk.status !== "CheckedIn") throw bad(`This booking is ${bk.status}, not checked in`);
  const now = Date.now();
  bk.overstayFee = overstayFee({ pricePerHour: bk.parking.pricePerHour, vehicleType: bk.vehicleType, endMs: bk.endTime.getTime(), outMs: now });
  bk.status = "Completed";
  bk.checkOutAt = new Date(now);
  if (bk.paymentStatus === "pending") bk.paymentStatus = "paid"; // collected at the gate
  await bk.save();
  // leaving early? release the unused part of the slot straight away
  await SlotLock.deleteMany({ booking: bk._id, bucket: { $gt: bucketOf(now) } });
  audit(req, "booking.check_out", { target: String(bk._id), meta: { code: bk.code, overstayFee: bk.overstayFee } });
  broadcastLot(bk.parking._id);
  res.json(bk);
});

router.get(
  "/bookings",
  validate({
    query: z.object({
      status: z.enum(["Confirmed", "CheckedIn", "Completed", "Cancelled", "NoShow"]).optional(),
      search: z.string().trim().max(30).optional(),
      limit: z.coerce.number().int().min(1).max(200).default(50),
    }),
  }),
  async (req, res) => {
    const { status, search, limit } = req.valid.query;
    const f = {};
    if (status) f.status = status;
    if (search) {
      const s = search.toUpperCase().replace(/[\s-]+/g, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      f.$or = [{ code: new RegExp(`^${s}`) }, { vehicleNumber: new RegExp(s) }];
    }
    res.json(await Booking.find(f).populate("parking", "name").populate("user", "name email").sort({ createdAt: -1 }).limit(limit));
  }
);

router.get("/audit", validate({ query: z.object({ limit: z.coerce.number().int().min(1).max(200).default(60), action: z.string().max(40).optional() }) }), async (req, res) => {
  const f = req.valid.query.action ? { action: new RegExp("^" + req.valid.query.action.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) } : {};
  res.json(await AuditLog.find(f).sort({ at: -1 }).limit(req.valid.query.limit).lean());
});

router.get("/users", async (_req, res) => {
  const [users, counts] = await Promise.all([
    User.find().sort({ createdAt: -1 }).limit(200).lean(),
    Booking.aggregate([{ $group: { _id: "$user", n: { $sum: 1 } } }]),
  ]);
  const byUser = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json(users.map((u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt, lockedUntil: u.lockUntil && u.lockUntil > new Date() ? u.lockUntil : null, bookings: byUser.get(String(u._id)) || 0 })));
});

module.exports = router;
