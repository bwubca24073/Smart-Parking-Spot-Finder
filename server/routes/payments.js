const crypto = require("crypto");
const router = require("express").Router();
const Booking = require("../models/Booking");
const { env } = require("../config/env");
const { authenticate, requireRole } = require("../middleware/auth");
const { validate, objectId, z } = require("../middleware/validate");
const { bad, forbidden, notFound } = require("../lib/errors");

const razorpayRequest = async (path, options = {}) => {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) throw bad("Online payments are not configured. Add Razorpay test keys to server/.env.");
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...options,
    headers: { Authorization: `Basic ${Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64")}`, "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw bad(data?.error?.description || "Payment provider request failed");
  return data;
};

router.post("/order", authenticate, validate({ body: z.object({ bookingId: objectId }) }), async (req, res) => {
  const booking = await Booking.findById(req.valid.body.bookingId);
  if (!booking) throw notFound("Booking not found");
  if (String(booking.user) !== req.user.id) throw forbidden();
  if (booking.status !== "Confirmed" || booking.paymentStatus !== "pending") throw bad("This booking is not awaiting payment");

  const order = await razorpayRequest("/orders", { method: "POST", body: JSON.stringify({ amount: Math.round(booking.totalPrice * 100), currency: "INR", receipt: `booking_${booking._id}`, notes: { bookingId: String(booking._id) } }) });
  booking.paymentProvider = "razorpay";
  booking.razorpayOrderId = order.id;
  await booking.save();
  res.status(201).json({ keyId: env.RAZORPAY_KEY_ID, orderId: order.id, amount: order.amount, currency: order.currency, bookingId: String(booking._id) });
});

router.post("/verify", authenticate, validate({ body: z.object({ bookingId: objectId, razorpay_order_id: z.string().min(1), razorpay_payment_id: z.string().min(1), razorpay_signature: z.string().min(1) }) }), async (req, res) => {
  const b = req.valid.body;
  const booking = await Booking.findById(b.bookingId);
  if (!booking) throw notFound("Booking not found");
  if (String(booking.user) !== req.user.id) throw forbidden();
  if (booking.razorpayOrderId !== b.razorpay_order_id) throw bad("Payment order does not match this booking");
  const expected = crypto.createHmac("sha256", env.RAZORPAY_KEY_SECRET || "").update(`${b.razorpay_order_id}|${b.razorpay_payment_id}`).digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(b.razorpay_signature))) throw bad("Payment verification failed");
  booking.paymentProvider = "razorpay";
  booking.razorpayPaymentId = b.razorpay_payment_id;
  booking.paymentStatus = "paid";
  await booking.save();
  res.json({ success: true, booking });
});

router.post("/ticket/verify", authenticate, requireRole("admin"), validate({ body: z.object({ ticket: z.string().min(20) }) }), async (req, res) => {
  let payload;
  try { payload = require("jsonwebtoken").verify(req.valid.body.ticket, env.JWT_SECRET); } catch { throw bad("Invalid or expired ticket QR"); }
  if (payload.type !== "parking_ticket") throw bad("Invalid ticket QR");
  const booking = await Booking.findById(payload.sub).populate("parking", "name address latitude longitude");
  if (!booking || booking.code !== payload.code) throw notFound("Ticket not found");
  res.json({ valid: true, booking });
});

module.exports = router;
