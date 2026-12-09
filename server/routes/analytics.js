const router = require("express").Router();
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Parking = require("../models/Parking");
const User = require("../models/User");
const Favorite = require("../models/Favorite");
const { env } = require("../config/env");
const { authenticate, requireRole } = require("../middleware/auth");
const { liveStatus } = require("../lib/availability");

const tz = (() => {
  const m = env.TZ_OFFSET_MIN, s = m < 0 ? "-" : "+", a = Math.abs(m);
  return `${s}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
})();

// revenue is net of refunds; includes overstay fees; paid or pending counts as booked revenue
const netExpr = { $subtract: [{ $add: ["$totalPrice", { $ifNull: ["$overstayFee", 0] }] }, { $ifNull: ["$refundAmount", 0] }] };
const DAY = 86400000;
const dayKey = (ms) => new Date(ms + env.TZ_OFFSET_MIN * 60000).toISOString().slice(0, 10);

function fillDays(rows, days, nowMs, fields) {
  const m = new Map(rows.map((r) => [r._id, r]));
  return Array.from({ length: days }, (_, i) => {
    const key = dayKey(nowMs - (days - 1 - i) * DAY);
    const r = m.get(key);
    return { date: key, ...Object.fromEntries(fields.map((f) => [f, r?.[f] ?? 0])) };
  });
}

// ───────────── Driver dashboard ─────────────
router.get("/me", authenticate, async (req, res) => {
  const uid = new mongoose.Types.ObjectId(req.user.id);
  const now = Date.now();
  const [totals, byMonth, topLots, upcoming, favorites] = await Promise.all([
    Booking.aggregate([
      { $match: { user: uid, status: { $in: ["Confirmed", "CheckedIn", "Completed", "NoShow", "Cancelled"] } } },
      { $group: {
          _id: null,
          bookings: { $sum: 1 },
          spent: { $sum: netExpr },
          refunded: { $sum: { $ifNull: ["$refundAmount", 0] } },
          hours: { $sum: { $cond: [{ $in: ["$status", ["Completed", "CheckedIn"]] }, { $divide: [{ $subtract: ["$endTime", "$startTime"] }, 3600000] }, 0] } },
          completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ["$status", "Cancelled"] }, 1, 0] } },
      } },
    ]),
    Booking.aggregate([
      { $match: { user: uid, startTime: { $gte: new Date(now - 180 * DAY) } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$startTime", timezone: tz } }, spent: { $sum: netExpr }, bookings: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: { user: uid, status: { $in: ["Completed", "CheckedIn", "Confirmed"] } } },
      { $group: { _id: "$parking", visits: { $sum: 1 }, spent: { $sum: netExpr } } },
      { $sort: { visits: -1 } }, { $limit: 5 },
      { $lookup: { from: "parkings", localField: "_id", foreignField: "_id", as: "p" } },
      { $project: { visits: 1, spent: 1, name: { $arrayElemAt: ["$p.name", 0] } } },
    ]),
    Booking.find({ user: uid, status: { $in: ["Confirmed", "CheckedIn"] }, endTime: { $gt: new Date(now) } })
      .populate("parking", "name address latitude longitude").sort({ startTime: 1 }).limit(5),
    Favorite.countDocuments({ user: uid }),
  ]);
  const t = totals[0] || { bookings: 0, spent: 0, refunded: 0, hours: 0, completed: 0, cancelled: 0 };
  res.json({
    totals: { ...t, hours: Math.round(t.hours * 10) / 10, favorites },
    spendByMonth: byMonth.map((m) => ({ month: m._id, spent: m.spent, bookings: m.bookings })),
    topLots: topLots.map((l) => ({ name: l.name || "Removed lot", visits: l.visits, spent: l.spent })),
    upcoming,
  });
});

// ───────────── Operator dashboard ─────────────
router.get("/admin", authenticate, requireRole("admin"), async (_req, res) => {
  const now = Date.now();
  const since14 = new Date(now - 14 * DAY);
  const since30 = new Date(now - 30 * DAY);
  const todayStart = new Date(Math.floor((now + env.TZ_OFFSET_MIN * 60000) / DAY) * DAY - env.TZ_OFFSET_MIN * 60000);
  const lots = await Parking.find().lean();

  const [kpi, today, revByDay, byHour, topLots, statusRows, vehicleRows, userCount, live] = await Promise.all([
    Booking.aggregate([{ $match: { startTime: { $gte: since30 } } }, { $group: { _id: null, revenue: { $sum: netExpr }, bookings: { $sum: 1 }, noShows: { $sum: { $cond: [{ $eq: ["$status", "NoShow"] }, 1, 0] } }, cancelled: { $sum: { $cond: [{ $eq: ["$status", "Cancelled"] }, 1, 0] } } } }]),
    Booking.aggregate([{ $match: { startTime: { $gte: todayStart } } }, { $group: { _id: null, revenue: { $sum: netExpr }, bookings: { $sum: 1 } } }]),
    Booking.aggregate([{ $match: { startTime: { $gte: since14 } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$startTime", timezone: tz } }, revenue: { $sum: netExpr }, bookings: { $sum: 1 } } }]),
    Booking.aggregate([{ $match: { startTime: { $gte: since30 }, status: { $ne: "Cancelled" } } }, { $group: { _id: { $hour: { date: "$startTime", timezone: tz } }, bookings: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { startTime: { $gte: since30 } } },
      { $group: { _id: "$parking", revenue: { $sum: netExpr }, bookings: { $sum: 1 } } },
      { $sort: { revenue: -1 } }, { $limit: 6 },
      { $lookup: { from: "parkings", localField: "_id", foreignField: "_id", as: "p" } },
      { $project: { revenue: 1, bookings: 1, name: { $arrayElemAt: ["$p.name", 0] } } },
    ]),
    Booking.aggregate([{ $match: { startTime: { $gte: since30 } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Booking.aggregate([{ $match: { startTime: { $gte: since30 }, status: { $ne: "Cancelled" } } }, { $group: { _id: "$vehicleType", n: { $sum: 1 } } }]),
    User.countDocuments(),
    liveStatus(lots.filter((l) => l.isActive)),
  ]);

  const liveRows = lots.filter((l) => l.isActive).map((l) => ({ id: l._id, name: l.name, ...live.get(String(l._id)) }));
  const totalSlots = liveRows.reduce((s, l) => s + l.total, 0);
  const freeSlots = liveRows.reduce((s, l) => s + l.free, 0);
  const k = kpi[0] || { revenue: 0, bookings: 0, noShows: 0, cancelled: 0 };
  const hourMap = new Map(byHour.map((h) => [h._id, h.bookings]));

  res.json({
    kpis: {
      revenue30d: k.revenue, bookings30d: k.bookings,
      revenueToday: today[0]?.revenue || 0, bookingsToday: today[0]?.bookings || 0,
      noShowRate: k.bookings ? Math.round((k.noShows / k.bookings) * 100) : 0,
      cancelRate: k.bookings ? Math.round((k.cancelled / k.bookings) * 100) : 0,
      users: userCount, lots: lots.length,
      liveOccupancy: totalSlots ? Math.round(((totalSlots - freeSlots) / totalSlots) * 100) : 0,
      totalSlots, freeSlots,
    },
    revenueByDay: fillDays(revByDay, 14, now, ["revenue", "bookings"]),
    bookingsByHour: Array.from({ length: 24 }, (_, h) => ({ hour: h, label: `${String(h).padStart(2, "0")}:00`, bookings: hourMap.get(h) || 0 })),
    topLots: topLots.map((t) => ({ name: t.name || "Removed lot", revenue: t.revenue, bookings: t.bookings })),
    statusBreakdown: statusRows.map((s) => ({ status: s._id, count: s.n })),
    vehicleSplit: vehicleRows.map((v) => ({ type: v._id, count: v.n })),
    live: liveRows,
  });
});

module.exports = router;
