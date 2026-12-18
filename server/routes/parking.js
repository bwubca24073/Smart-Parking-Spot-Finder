const router = require("express").Router();
const Parking = require("../models/Parking");
const SlotLock = require("../models/SlotLock");
const Booking = require("../models/Booking");
const Favorite = require("../models/Favorite");
const { env } = require("../config/env");
const { validate, objectId, z } = require("../middleware/validate");
const { authenticate, requireRole } = require("../middleware/auth");
const { quote, VEHICLE_TYPES } = require("../lib/pricing");
const { roundUpToBucket, BUCKET_MS } = require("../lib/buckets");
const { liveStatus, reservedCountByLot, takenSlots, slotStatuses, forecast } = require("../lib/availability");
const { distanceKm } = require("../lib/geo");
const { broadcastLot } = require("../lib/live");
const { audit } = require("../lib/audit");
const { notFound, conflict } = require("../lib/errors");
const { importOpenStreetMapParking, geocodeOpenStreetMap } = require("../lib/overpass");

const amenitiesSchema = z.object({
  cctv: z.boolean().default(false),
  guard: z.boolean().default(false),
  lighting: z.boolean().default(false),
  barrier: z.boolean().default(false),
  covered: z.boolean().default(false),
  evCharging: z.boolean().default(false),
  disabledAccess: z.boolean().default(false),
});

const lotBody = z.object({
  name: z.string().trim().min(2).max(80),
  address: z.string().trim().min(3).max(200),
  description: z.string().trim().max(500).optional().default(""),
  pricePerHour: z.number().min(0).max(10000),
  totalSlots: z.number().int().min(1).max(2000),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  image: z.string().trim().url().max(500).or(z.literal("")).optional().default(""),
  amenities: amenitiesSchema.optional().default({}),
  isActive: z.boolean().optional().default(true),
});

const searchQuery = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().int().min(250).max(10000).default(5000),
  start: z.coerce.number().int().optional(), // epoch ms
  duration: z.coerce.number().int().min(30).max(1440).default(60), // minutes
  vehicleType: z.enum(VEHICLE_TYPES).default("car"),
  q: z.string().trim().max(60).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  features: z.string().max(200).optional(), // comma list: cctv,guard,evCharging...
  sort: z.enum(["smart", "distance", "price", "safety", "availability"]).default("smart"),
});

const norm = (v, min, max) => (max === min ? 0 : (v - min) / (max - min));

// ───────────── Public: smart search ─────────────
router.get("/", validate({ query: searchQuery }), async (req, res) => {
  const { lat, lng, radius, start, duration, vehicleType, q, maxPrice, features, sort } = req.valid.query;
  const filter = { isActive: true };
  if (q) filter.$or = [{ name: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }, { address: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }];
  if (maxPrice !== undefined) filter.pricePerHour = { $lte: maxPrice };
  const allowed = ["cctv", "guard", "lighting", "barrier", "covered", "evCharging", "disabledAccess"];
  for (const f of (features || "").split(",").map((s) => s.trim()).filter((f) => allowed.includes(f)))
    filter[`amenities.${f}`] = true;

  let lots = await Parking.find(filter).lean();
  if (lat !== undefined && lng !== undefined) {
    const nearbyLots = lots.filter((lot) => distanceKm({ latitude: lat, longitude: lng }, lot) <= radius / 1000);
    // A user may be outside demo Malda. Keep the page useful by falling back
    // to MongoDB demo facilities when no location is inside the radius.
    lots = nearbyLots.length || q ? nearbyLots : await Parking.find({
      ...filter,
      $or: [{ source: "demo" }, { source: { $exists: false } }],
    }).lean();
  }
  const startMs = start ? Math.max(start, roundUpToBucket(Date.now()) - BUCKET_MS) : roundUpToBucket(Date.now());
  const endMs = startMs + duration * 60000;

  const [live, reserved] = await Promise.all([
    liveStatus(lots),
    reservedCountByLot(lots.map((l) => l._id), startMs, endMs),
  ]);

  let items = lots.map((l) => {
    const r = reserved.get(String(l._id)) || 0;
    const freeInWindow = Math.max(0, l.totalSlots - r);
    const q2 = quote({
      pricePerHour: l.pricePerHour, startMs, endMs, vehicleType,
      occupancyRatio: l.totalSlots ? r / l.totalSlots : 1, tzOffsetMin: env.TZ_OFFSET_MIN,
    });
    return {
      ...l,
      distanceKm: lat !== undefined && lng !== undefined ? distanceKm({ latitude: lat, longitude: lng }, l) : null,
      live: live.get(String(l._id)),
      window: { startTime: new Date(startMs), endTime: new Date(endMs), free: freeInWindow, price: q2.total, demandMultiplier: q2.demandMultiplier },
    };
  });

  // Smart score: 35% distance, 25% price, 20% safety, 20% availability (all normalised 0..1, higher = better)
  const prices = items.map((i) => i.window.price);
  const dists = items.map((i) => i.distanceKm ?? 0);
  const hasDist = items.some((i) => i.distanceKm !== null);
  const pMin = Math.min(...prices), pMax = Math.max(...prices);
  const dMin = Math.min(...dists), dMax = Math.max(...dists);
  for (const i of items) {
    const price = 1 - norm(i.window.price, pMin, pMax);
    const dist = hasDist ? 1 - norm(i.distanceKm, dMin, dMax) : 0.5;
    const safety = i.safetyScore / 100;
    const avail = i.window.free / i.totalSlots;
    const w = hasDist ? { d: 0.35, p: 0.25, s: 0.2, a: 0.2 } : { d: 0, p: 0.4, s: 0.3, a: 0.3 };
    i.smartScore = Math.round((w.d * dist + w.p * price + w.s * safety + w.a * avail) * 100);
    i.bookable = i.window.free > 0;
  }

  const sorters = {
    smart: (a, b) => b.smartScore - a.smartScore,
    distance: (a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9),
    price: (a, b) => a.window.price - b.window.price,
    safety: (a, b) => b.safetyScore - a.safetyScore,
    availability: (a, b) => b.window.free - a.window.free,
  };
  items.sort(sorters[sort]);
  if (items.length) items[0].recommended = sort === "smart" && items[0].bookable;
  res.json(items);
});

// ───────────── Public: one lot ─────────────
router.get(
  "/nearby",
  validate({ query: z.object({
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
    radius: z.coerce.number().int().min(250).max(10000).default(5000),
  }) }),
  async (req, res) => {
    let imported = [];
    let warning = "";
    try {
      imported = await importOpenStreetMapParking(req.valid.query);
    } catch (error) {
      warning = "OpenStreetMap is temporarily unavailable; showing MongoDB demo facilities.";
      console.warn("OSM nearby import skipped:", error.message);
    }
    for (const item of imported) {
      await Parking.findOneAndUpdate(
        { osmId: item.osmId },
        { $set: item },
        { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
      );
    }
    res.json({ source: "openstreetmap", imported: imported.length, radius: req.valid.query.radius, fallback: true, warning });
  }
);

router.get("/geocode", validate({ query: z.object({ q: z.string().trim().min(2).max(120) }) }), async (req, res) => {
  const place = await geocodeOpenStreetMap(req.valid.query.q);
  if (!place) return res.status(404).json({ message: "Location not found. Try a city, neighbourhood or landmark." });
  res.json(place);
});

router.get(
  "/:id",
  validate({
    params: z.object({ id: objectId }),
    query: z.object({
      start: z.coerce.number().int().optional(),
      duration: z.coerce.number().int().min(30).max(1440).default(60),
      vehicleType: z.enum(VEHICLE_TYPES).default("car"),
    }),
  }),
  async (req, res) => {
    const lot = await Parking.findOne({ _id: req.valid.params.id, isActive: true }).lean();
    if (!lot) throw notFound("Parking lot not found");
    const { start, duration, vehicleType } = req.valid.query;
    const startMs = start ? Math.max(start, roundUpToBucket(Date.now()) - BUCKET_MS) : roundUpToBucket(Date.now());
    const endMs = startMs + duration * 60000;
    const [live, taken, slots] = await Promise.all([
      liveStatus([lot]),
      takenSlots(lot._id, startMs, endMs),
      slotStatuses(lot, startMs, endMs),
    ]);
    const ratio = taken.length / lot.totalSlots;
    res.json({
      ...lot,
      live: live.get(String(lot._id)),
      window: {
        startTime: new Date(startMs), endTime: new Date(endMs),
        takenSlots: taken, slots, free: slots.filter((slot) => slot.status === "available").length,
        quote: quote({ pricePerHour: lot.pricePerHour, startMs, endMs, vehicleType, occupancyRatio: ratio, tzOffsetMin: env.TZ_OFFSET_MIN }),
      },
    });
  }
);

router.get("/:id/forecast", validate({ params: z.object({ id: objectId }) }), async (req, res) => {
  const lot = await Parking.findOne({ _id: req.valid.params.id, isActive: true }).lean();
  if (!lot) throw notFound("Parking lot not found");
  res.json(await forecast(lot, 12));
});

// ───────────── Admin only: manage lots ─────────────
// Import real parking locations from OpenStreetMap into MongoDB. Availability
// remains demo data and is never inferred from OSM.
router.post("/import-osm", authenticate, requireRole("admin"), validate({
  body: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    radius: z.number().int().min(250).max(10000).default(5000),
  }),
}), async (req, res) => {
  const imported = await importOpenStreetMapParking(req.valid.body);
  const saved = [];
  for (const item of imported) {
    const lot = await Parking.findOneAndUpdate(
      { osmId: item.osmId },
      { $set: item },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    saved.push(lot);
  }
  res.json({ source: "openstreetmap", count: saved.length, lots: saved });
});

router.post("/", authenticate, requireRole("admin"), validate({ body: lotBody }), async (req, res) => {
  const lot = await Parking.create(req.valid.body);
  audit(req, "parking.create", { target: String(lot._id), meta: { name: lot.name } });
  res.status(201).json(lot);
});

router.put(
  "/:id",
  authenticate, requireRole("admin"),
  validate({ params: z.object({ id: objectId }), body: lotBody }),
  async (req, res) => {
    const lot = await Parking.findById(req.valid.params.id);
    if (!lot) throw notFound("Parking lot not found");
    const body = req.valid.body;
    if (body.totalSlots < lot.totalSlots) {
      const blocked = await SlotLock.exists({ parking: lot._id, slotNumber: { $gt: body.totalSlots }, expireAt: { $gt: new Date() } });
      if (blocked) throw conflict("Can't reduce slots: upcoming bookings use higher-numbered slots");
    }
    lot.set(body);
    await lot.save(); // runs the safety-score hook
    audit(req, "parking.update", { target: String(lot._id) });
    broadcastLot(lot._id);
    res.json(lot);
  }
);

router.delete("/:id", authenticate, requireRole("admin"), validate({ params: z.object({ id: objectId }) }), async (req, res) => {
  const lot = await Parking.findById(req.valid.params.id);
  if (!lot) throw notFound("Parking lot not found");
  const active = await Booking.countDocuments({ parking: lot._id, status: { $in: ["Confirmed", "CheckedIn"] } });
  if (active) {
    // keep history & active tickets intact: hide the lot instead of deleting it
    lot.isActive = false;
    await lot.save();
    audit(req, "parking.deactivate", { target: String(lot._id), meta: { activeBookings: active } });
    return res.json({ success: true, deactivated: true, message: `Lot hidden (it still has ${active} active booking(s)).` });
  }
  await Promise.all([lot.deleteOne(), Favorite.deleteMany({ parking: lot._id })]);
  audit(req, "parking.delete", { target: String(lot._id), meta: { name: lot.name } });
  res.json({ success: true });
});

// Admin: list ALL lots including hidden ones
router.get("/admin/all", authenticate, requireRole("admin"), async (_req, res) => {
  const lots = await Parking.find().sort({ createdAt: -1 }).lean();
  const live = await liveStatus(lots);
  res.json(lots.map((l) => ({ ...l, live: live.get(String(l._id)) })));
});

module.exports = router;
