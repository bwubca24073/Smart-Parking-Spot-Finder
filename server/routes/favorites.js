const router = require("express").Router();
const Favorite = require("../models/Favorite");
const Parking = require("../models/Parking");
const { validate, objectId, z } = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const { liveStatus } = require("../lib/availability");
const { notFound } = require("../lib/errors");

router.use(authenticate);

router.get("/", async (req, res) => {
  const favs = await Favorite.find({ user: req.user.id }).populate("parking").sort({ createdAt: -1 }).lean();
  const lots = favs.map((f) => f.parking).filter((p) => p && p.isActive);
  const live = await liveStatus(lots);
  res.json(lots.map((p) => ({ ...p, live: live.get(String(p._id)) })));
});

router.get("/ids", async (req, res) => {
  const favs = await Favorite.find({ user: req.user.id }).select("parking").lean();
  res.json(favs.map((f) => String(f.parking)));
});

// idempotent: adding twice is fine
router.post("/", validate({ body: z.object({ parkingId: objectId }) }), async (req, res) => {
  if (!(await Parking.exists({ _id: req.valid.body.parkingId, isActive: true }))) throw notFound("Parking lot not found");
  await Favorite.updateOne(
    { user: req.user.id, parking: req.valid.body.parkingId },
    { $setOnInsert: { user: req.user.id, parking: req.valid.body.parkingId } },
    { upsert: true }
  );
  res.status(201).json({ success: true });
});

router.delete("/:parkingId", validate({ params: z.object({ parkingId: objectId }) }), async (req, res) => {
  await Favorite.deleteOne({ user: req.user.id, parking: req.valid.params.parkingId }); // scoped to the caller
  res.json({ success: true });
});

module.exports = router;
