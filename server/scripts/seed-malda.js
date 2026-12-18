const crypto = require("crypto");
const mongoose = require("mongoose");
const { env } = require("../config/env");
const connectDB = require("../config/db");
const Parking = require("../models/Parking");
const Booking = require("../models/Booking");
const SlotLock = require("../models/SlotLock");
const User = require("../models/User");
const { MALDA_DEMO_PARKING } = require("../data/maldaDemoParking");
const { bucketsForRange } = require("../lib/buckets");
const { quote } = require("../lib/pricing");

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () => Array.from(crypto.randomBytes(8), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");

async function main() {
  if (!env.MONGO_URI) throw new Error("MONGO_URI is not set");
  await connectDB();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  const existing = new Set((await Parking.find({ source: "demo" }).select("name").lean()).map((lot) => lot.name));
  const missing = MALDA_DEMO_PARKING.filter((lot) => !existing.has(lot.name));
  if (missing.length) await Parking.insertMany(missing);
  const lots = await Parking.find({ source: "demo", name: { $in: MALDA_DEMO_PARKING.map((lot) => lot.name) } });

  const demoUser = await User.findOne({ email: "demo@parkpilot.dev" });
  if (!demoUser) throw new Error("Run the main seed first so demo@parkpilot.dev exists");

  const now = Date.now();
  for (const [index, lot] of lots.entries()) {
    // Different current sensor counts make the slot map visibly varied.
    const occupied = Math.min(lot.totalSlots - 1, (index * 7 + 3) % Math.max(4, Math.floor(lot.totalSlots * 0.55)));
    lot.sensorOccupied = occupied;
    lot.lastSensorUpdate = new Date(now);
    await lot.save();

    const vehicleNumber = `DEMO${String(index + 1).padStart(4, "0")}`;
    if (await Booking.exists({ parking: lot._id, vehicleNumber, status: { $in: ["Confirmed", "CheckedIn"] } })) continue;
    const isOccupied = index % 5 === 0;
    const start = isOccupied
      ? Math.floor(now / 1800000) * 1800000 - 1800000
      : Math.ceil((now + (index % 4 + 2) * 3600000) / 1800000) * 1800000;
    const end = start + ((index % 3) + 1) * 3600000;
    const q = quote({ pricePerHour: lot.pricePerHour, startMs: start, endMs: end, vehicleType: index % 5 === 0 ? "suv" : "car", occupancyRatio: 0.2, tzOffsetMin: env.TZ_OFFSET_MIN });
    const booking = await Booking.create({
      code: makeCode(), user: demoUser._id, parking: lot._id, slotNumber: lot.totalSlots > 1 ? 2 : 1,
      startTime: new Date(start), endTime: new Date(end), vehicleNumber,
      vehicleType: index % 5 === 0 ? "suv" : "car", pricing: { baseRate: lot.pricePerHour, vehicleMultiplier: q.vehicleMultiplier, demandMultiplier: q.demandMultiplier },
      totalPrice: q.total, paymentMethod: "pay_at_venue", paymentStatus: "pending", status: isOccupied ? "CheckedIn" : "Confirmed", checkInAt: isOccupied ? new Date(now) : undefined,
    });
    await SlotLock.insertMany(bucketsForRange(start, end).map((bucket) => ({ parking: lot._id, slotNumber: booking.slotNumber, bucket, booking: booking._id, expireAt: new Date(end + 3600000) })));
  }
  console.log(`Malda demo seed complete: ${lots.length} facilities, ${missing.length} newly inserted`);
  await mongoose.disconnect();
}

main().catch(async (error) => { console.error("Malda seed failed:", error.message); await mongoose.disconnect().catch(() => {}); process.exit(1); });
