const mongoose = require("mongoose");
const SlotLock = require("../models/SlotLock");
const Booking = require("../models/Booking");
const { bucketOf, bucketsForRange } = require("./buckets");
const { occupancyStatus, localHour } = require("./pricing");
const { env } = require("../config/env");

const oid = (id) => new mongoose.Types.ObjectId(String(id));

/** slot numbers already reserved anywhere inside [startMs, endMs) */
async function takenSlots(parkingId, startMs, endMs) {
  const buckets = bucketsForRange(startMs, endMs);
  return SlotLock.distinct("slotNumber", {
    parking: oid(parkingId),
    bucket: { $gte: buckets[0], $lte: buckets[buckets.length - 1] },
  });
}

/**
 * Return a user-facing state for every slot in a requested window.
 * Reservation locks are authoritative for "booked". Checked-in bookings
 * override that state with "occupied"; fresh sensor readings fill in the
 * remaining occupied spaces for the live, current-time window.
 */
async function slotStatuses(parking, startMs, endMs, nowMs = Date.now()) {
  const [locked, checkedIn] = await Promise.all([
    takenSlots(parking._id, startMs, endMs),
    Booking.find({
      parking: parking._id,
      status: "CheckedIn",
      startTime: { $lt: new Date(endMs) },
      endTime: { $gt: new Date(startMs) },
    }).select("slotNumber").lean(),
  ]);
  const status = new Map(Array.from({ length: parking.totalSlots }, (_, i) => [i + 1, "available"]));
  for (const slot of locked) status.set(slot, "booked");
  for (const booking of checkedIn) status.set(booking.slotNumber, "occupied");

  const sensorsOnline = parking.lastSensorUpdate && nowMs - new Date(parking.lastSensorUpdate).getTime() < 5 * 60 * 1000;
  const isCurrentWindow = startMs <= nowMs && endMs > nowMs;
  if (sensorsOnline && isCurrentWindow) {
    const occupied = Math.max(0, Math.min(parking.totalSlots, parking.sensorOccupied || 0));
    let alreadyOccupied = [...status.values()].filter((s) => s === "occupied").length;
    for (const [number, value] of status) {
      if (alreadyOccupied >= occupied) break;
      if (value === "available") { status.set(number, "occupied"); alreadyOccupied += 1; }
    }
  }
  return [...status].map(([number, state]) => ({ number, status: state }));
}

/** same, but for many lots at once -> Map(parkingId -> number of reserved slots) */
async function reservedCountByLot(parkingIds, startMs, endMs) {
  const buckets = bucketsForRange(startMs, endMs);
  const rows = await SlotLock.aggregate([
    {
      $match: {
        parking: { $in: parkingIds.map(oid) },
        bucket: { $gte: buckets[0], $lte: buckets[buckets.length - 1] },
      },
    },
    { $group: { _id: { p: "$parking", s: "$slotNumber" } } },
    { $group: { _id: "$_id.p", n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

/**
 * Live status right now.
 *   occupied  = max(IoT sensor count, cars checked in by the gate)
 *   reserved  = confirmed bookings whose window has started but car not arrived yet
 *   free      = total - occupied - reserved
 */
async function liveStatus(parkings, nowMs = Date.now()) {
  if (!parkings.length) return new Map();
  const now = new Date(nowMs);
  const rows = await Booking.aggregate([
    {
      $match: {
        parking: { $in: parkings.map((p) => p._id) },
        $or: [
          { status: "CheckedIn" },
          { status: "Confirmed", startTime: { $lte: now }, endTime: { $gt: now } },
        ],
      },
    },
    { $group: { _id: { p: "$parking", s: "$status" }, n: { $sum: 1 } } },
  ]);
  const counts = new Map();
  for (const r of rows) {
    const k = String(r._id.p);
    const c = counts.get(k) || { checkedIn: 0, reserved: 0 };
    if (r._id.s === "CheckedIn") c.checkedIn = r.n;
    else c.reserved = r.n;
    counts.set(k, c);
  }
  const out = new Map();
  for (const p of parkings) {
    const c = counts.get(String(p._id)) || { checkedIn: 0, reserved: 0 };
    // sensor readings older than 5 minutes are ignored (a dead sensor must not mark a lot as full forever)
    const sensorsOnline = !!p.lastSensorUpdate && nowMs - new Date(p.lastSensorUpdate).getTime() < 5 * 60 * 1000;
    const occupied = Math.min(p.totalSlots, Math.max(sensorsOnline ? p.sensorOccupied || 0 : 0, c.checkedIn));
    const reserved = Math.min(p.totalSlots - occupied, c.reserved);
    const free = Math.max(0, p.totalSlots - occupied - reserved);
    const ratio = p.totalSlots ? (p.totalSlots - free) / p.totalSlots : 1;
    out.set(String(p._id), {
      free, occupied, reserved,
      total: p.totalSlots,
      occupancyRatio: Math.round(ratio * 100) / 100,
      status: occupancyStatus(ratio),
      sensorsOnline,
    });
  }
  return out;
}

/**
 * Demand-based forecast for the next `hours` hours.
 *   booked   = reservations that already exist for that hour (certain)
 *   typical  = average concurrent bookings at that hour-of-day over the last 14 days (history)
 *   expected = max(booked, typical)   -> a transparent heuristic, not a black-box ML model
 */
async function forecast(parking, hours = 12, nowMs = Date.now()) {
  const HOUR = 3600000;
  const since = new Date(nowMs - 14 * 24 * HOUR);
  const history = await Booking.find({
    parking: parking._id,
    status: { $in: ["Completed", "CheckedIn", "Confirmed", "NoShow"] },
    startTime: { $gte: since, $lt: new Date(nowMs) },
  }).select("startTime endTime").lean();

  const perHourOfDay = Array(24).fill(0);
  for (const b of history) {
    for (let t = Math.floor(b.startTime.getTime() / HOUR) * HOUR; t < b.endTime.getTime(); t += HOUR) {
      perHourOfDay[localHour(t, env.TZ_OFFSET_MIN)] += 1;
    }
  }
  const typicalAt = (h) => perHourOfDay[h] / 14;

  const startHour = Math.floor(nowMs / HOUR) * HOUR;
  const endHour = startHour + hours * HOUR;
  const upcoming = await Booking.find({
    parking: parking._id,
    status: { $in: ["Confirmed", "CheckedIn"] },
    startTime: { $lt: new Date(endHour) },
    endTime: { $gt: new Date(startHour) },
  }).select("startTime endTime").lean();

  const out = [];
  for (let i = 0; i < hours; i++) {
    const t = startHour + i * HOUR;
    const booked = upcoming.filter((b) => b.startTime.getTime() < t + HOUR && b.endTime.getTime() > t).length;
    const typical = typicalAt(localHour(t, env.TZ_OFFSET_MIN));
    const expected = Math.min(parking.totalSlots, Math.max(booked, Math.round(typical)));
    out.push({
      hour: new Date(t).toISOString(),
      booked,
      typical: Math.round(typical * 10) / 10,
      expectedOccupied: expected,
      expectedFree: parking.totalSlots - expected,
      status: occupancyStatus(expected / parking.totalSlots),
    });
  }
  return out;
}

module.exports = { takenSlots, slotStatuses, reservedCountByLot, liveStatus, forecast, oid, bucketOf };
