// IoT ingestion endpoint. Real hardware (ESP32 + ultrasonic/IR sensors, or an ANPR camera
// gateway) POSTs the number of physically occupied bays here.
const router = require("express").Router();
const crypto = require("crypto");
const Parking = require("../models/Parking");
const { env } = require("../config/env");
const { validate, objectId, z } = require("../middleware/validate");
const { iotLimiter } = require("../middleware/rateLimiters");
const { broadcastLot } = require("../lib/live");
const { unauthorized, notFound } = require("../lib/errors");

const digest = (s) => crypto.createHash("sha256").update(String(s)).digest();

const deviceAuth = (req, _res, next) => {
  const key = req.get("x-api-key");
  // constant-time comparison so response time can't leak the key
  if (!env.IOT_API_KEY || !key || !crypto.timingSafeEqual(digest(key), digest(env.IOT_API_KEY))) throw unauthorized("Invalid device key");
  next();
};

router.post(
  "/telemetry",
  iotLimiter, deviceAuth,
  validate({ body: z.object({ parkingId: objectId, occupied: z.number().int().min(0).max(5000) }) }),
  async (req, res) => {
    const lot = await Parking.findById(req.valid.body.parkingId);
    if (!lot) throw notFound("Unknown parking lot");
    lot.sensorOccupied = Math.min(req.valid.body.occupied, lot.totalSlots);
    lot.lastSensorUpdate = new Date();
    await lot.save();
    broadcastLot(lot._id);
    res.json({ success: true, sensorOccupied: lot.sensorOccupied });
  }
);

module.exports = router;
