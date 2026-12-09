/* Seeds demo data:  npm run seed          (adds users + lots if missing)
 *                   npm run seed:reset    (wipes the database first)
 * Coordinates are approximate sample locations around Kolkata. Edit freely. */
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { env } = require("../config/env");
const connectDB = require("../config/db");
const User = require("../models/User");
const Parking = require("../models/Parking");
const Booking = require("../models/Booking");
const SlotLock = require("../models/SlotLock");
const { bucketsForRange, BUCKET_MS } = require("../lib/buckets");
const { quote } = require("../lib/pricing");

const A = (o) => ({ cctv: false, guard: false, lighting: false, barrier: false, covered: false, evCharging: false, disabledAccess: false, ...o });
const LOTS = [
  { name: "Salt Lake City Centre Parking", address: "Sector V, Salt Lake, Kolkata", pricePerHour: 40, totalSlots: 120, latitude: 22.5867, longitude: 88.4171, amenities: A({ cctv: true, guard: true, lighting: true, barrier: true, covered: true, evCharging: true, disabledAccess: true }), description: "Multi-level covered parking next to the IT hub. EV chargers on level 1." },
  { name: "Park Street Multi-Level", address: "Park Street, Kolkata", pricePerHour: 60, totalSlots: 80, latitude: 22.5524, longitude: 88.3516, amenities: A({ cctv: true, guard: true, lighting: true, barrier: true, covered: true }), description: "Walk to restaurants and nightlife. Busiest in the evening." },
  { name: "New Town Eco Park Gate Lot", address: "Action Area II, New Town, Kolkata", pricePerHour: 30, totalSlots: 150, latitude: 22.6026, longitude: 88.467, amenities: A({ cctv: true, lighting: true, evCharging: true, disabledAccess: true }), description: "Large open lot beside Eco Park. Best on weekdays." },
  { name: "Esplanade Metro Parking", address: "Esplanade, Kolkata", pricePerHour: 50, totalSlots: 60, latitude: 22.5645, longitude: 88.351, amenities: A({ cctv: true, guard: true, lighting: true, barrier: true }), description: "Right at the metro interchange. Fills up early." },
  { name: "Howrah Station Parking", address: "Howrah Station Rd, Howrah", pricePerHour: 35, totalSlots: 100, latitude: 22.5839, longitude: 88.3426, amenities: A({ cctv: true, lighting: true }), description: "Short-stay parking for rail passengers." },
  { name: "Airport Gate-1 Parking", address: "Kolkata Airport, Dum Dum", pricePerHour: 70, totalSlots: 200, latitude: 22.6547, longitude: 88.4467, amenities: A({ cctv: true, guard: true, lighting: true, barrier: true, covered: true, evCharging: true, disabledAccess: true }), description: "Long-stay friendly. Shuttle to the terminal every 10 minutes." },
  { name: "Dum Dum Metro Lot", address: "Dum Dum Metro Station, Kolkata", pricePerHour: 25, totalSlots: 70, latitude: 22.6234, longitude: 88.393, amenities: A({ cctv: true, lighting: true, barrier: true }), description: "Park & ride for commuters." },
  { name: "Barasat Court More Lot", address: "Court More, Barasat", pricePerHour: 20, totalSlots: 40, latitude: 22.7241, longitude: 88.4813, amenities: A({ lighting: true }), description: "Small, cheap, no frills." },
];

const CODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = () => Array.from(crypto.randomBytes(8), (b) => CODE[b % CODE.length]).join("");
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rnd = (a, b) => a + Math.random() * (b - a);
// weighted start hours: morning and evening rush
const HOUR_W = [1, 0.5, 0.3, 0.3, 0.5, 1, 2, 4, 8, 9, 7, 5, 5, 5, 5, 5, 6, 9, 10, 8, 5, 3, 2, 1.5];
function pickHour() {
  const total = HOUR_W.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let h = 0; h < 24; h++) { r -= HOUR_W[h]; if (r <= 0) return h; }
  return 12;
}

async function main() {
  if (!env.MONGO_URI) throw new Error("MONGO_URI is not set (copy server/.env.example to server/.env)");
  await connectDB();
  if (process.argv.includes("--reset")) {
    if (env.isProd && !process.argv.includes("--force")) throw new Error("Refusing to wipe a production database without --force");
    await mongoose.connection.dropDatabase();
    console.log("🧹 Database wiped");
  }
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@parkpilot.dev").toLowerCase();
  const adminPw = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
  const hash = (p) => bcrypt.hash(p, env.BCRYPT_ROUNDS);

  const admin = (await User.findOne({ email: adminEmail })) || (await User.create({ name: "ParkPilot Admin", email: adminEmail, password: await hash(adminPw), role: "admin" }));
  const demo = (await User.findOne({ email: "demo@parkpilot.dev" })) || (await User.create({ name: "Demo Driver", email: "demo@parkpilot.dev", password: await hash("Demo@12345"), role: "user" }));

  if (await Parking.countDocuments()) {
    console.log("ℹ️  Lots already exist - skipping lots/history (use `npm run seed:reset` for a fresh start)");
  } else {
    const lots = await Parking.create(LOTS);
    console.log(`🅿️  ${lots.length} parking lots created`);

    const drivers = [demo];
    const pw = await hash(crypto.randomBytes(12).toString("hex")); // sample drivers can't be logged into
    for (let i = 1; i <= 12; i++) drivers.push(await User.create({ name: `Sample Driver ${i}`, email: `driver${i}@parkpilot.dev`, password: pw }));

    // 30 days of history so the charts look alive
    const now = Date.now();
    const docs = [];
    for (const lot of lots) {
      const perDay = Math.max(4, Math.round(lot.totalSlots / 6));
      for (let d = 30; d >= 1; d--) {
        const n = Math.round(perDay * rnd(0.6, 1.3) * (d % 7 === 0 || d % 7 === 6 ? 0.8 : 1));
        for (let i = 0; i < n; i++) {
          const dayStart = Math.floor((now - d * 86400000 + env.TZ_OFFSET_MIN * 60000) / 86400000) * 86400000 - env.TZ_OFFSET_MIN * 60000;
          const start = dayStart + pickHour() * 3600000 + (Math.random() < 0.5 ? 0 : BUCKET_MS);
          const dur = pick([1, 1, 2, 2, 2, 3, 4, 6]) * 3600000;
          const vehicleType = pick(["car", "car", "car", "suv", "bike", "bike"]);
          const q = quote({ pricePerHour: lot.pricePerHour, startMs: start, endMs: start + dur, vehicleType, occupancyRatio: rnd(0, 0.9), tzOffsetMin: env.TZ_OFFSET_MIN });
          const roll = Math.random();
          let status = "Completed", refund = 0, paymentStatus = "paid", extra = {};
          if (roll < 0.08) { status = "Cancelled"; refund = Math.random() < 0.7 ? q.total : Math.round(q.total / 2); paymentStatus = refund === q.total ? "refunded" : "partially_refunded"; extra.cancelledAt = new Date(start - 3600000); }
          else if (roll < 0.12) status = "NoShow";
          else { extra.checkInAt = new Date(start + rnd(0, 600000)); extra.checkOutAt = new Date(start + dur + rnd(-600000, 900000)); }
          docs.push({
            code: code(), user: pick(drivers)._id, parking: lot._id, slotNumber: 1 + Math.floor(Math.random() * lot.totalSlots),
            startTime: new Date(start), endTime: new Date(start + dur), vehicleNumber: `WB0${1 + Math.floor(Math.random() * 9)}${pick(["AB", "CD", "EF", "GH"])}${1000 + Math.floor(Math.random() * 8999)}`,
            vehicleType, pricing: { baseRate: lot.pricePerHour, vehicleMultiplier: q.vehicleMultiplier, demandMultiplier: q.demandMultiplier },
            totalPrice: q.total, refundAmount: refund, paymentMethod: pick(["upi", "upi", "card"]), paymentStatus, status,
            createdAt: new Date(start - rnd(3600000, 86400000)), updatedAt: new Date(start), ...extra,
          });
        }
      }
    }
    await Booking.insertMany(docs, { ordered: false });
    console.log(`📈 ${docs.length} historical bookings created`);

    // two upcoming bookings for the demo driver (with real slot locks)
    for (const [i, lot] of [lots[0], lots[1]].entries()) {
      const start = Math.ceil((now + (i + 2) * 3600000) / BUCKET_MS) * BUCKET_MS;
      const end = start + 2 * 3600000;
      const q = quote({ pricePerHour: lot.pricePerHour, startMs: start, endMs: end, vehicleType: "car", occupancyRatio: 0.1, tzOffsetMin: env.TZ_OFFSET_MIN });
      const bk = await Booking.create({ code: code(), user: demo._id, parking: lot._id, slotNumber: 1, startTime: new Date(start), endTime: new Date(end), vehicleNumber: "WB02AB1234", vehicleType: "car", pricing: { baseRate: lot.pricePerHour, vehicleMultiplier: 1, demandMultiplier: q.demandMultiplier }, totalPrice: q.total });
      await SlotLock.insertMany(bucketsForRange(start, end).map((bucket) => ({ parking: lot._id, slotNumber: 1, bucket, booking: bk._id, expireAt: new Date(end + 3600000) })));
    }
    console.log("🎟️  2 upcoming bookings for the demo driver");
  }

  console.log(`\n✅ Seed complete\n   Admin : ${admin.email} / ${adminPw}\n   Driver: ${demo.email} / Demo@12345\n   ⚠️  Change these passwords before deploying anywhere public.\n`);
  await mongoose.disconnect();
}

main().catch((e) => { console.error("❌ Seed failed:", e.message); process.exit(1); });
