const test = require("node:test");
const assert = require("node:assert/strict");
const { quote, refundFor, overstayFee, timeMultiplier, demandMultiplier, occupancyStatus } = require("../lib/pricing");
const { bucketsForRange, BUCKET_MS } = require("../lib/buckets");

const HOUR = 3600000;
// 2026-01-05 05:30 UTC = 11:00 IST (a normal-rate hour)
const noonIst = Date.UTC(2026, 0, 5, 5, 30);

test("bucketsForRange covers half-hour buckets", () => {
  assert.equal(bucketsForRange(noonIst, noonIst + HOUR).length, 2);
  assert.equal(bucketsForRange(noonIst, noonIst + BUCKET_MS).length, 1);
});

test("flat price at normal hours, empty lot, car", () => {
  const q = quote({ pricePerHour: 40, startMs: noonIst, endMs: noonIst + 2 * HOUR, vehicleType: "car", occupancyRatio: 0 });
  assert.equal(q.total, 80);
  assert.equal(q.demandMultiplier, 1);
});

test("bike is half price, SUV costs 30% more", () => {
  const base = { pricePerHour: 100, startMs: noonIst, endMs: noonIst + HOUR, occupancyRatio: 0 };
  assert.equal(quote({ ...base, vehicleType: "bike" }).total, 50);
  assert.equal(quote({ ...base, vehicleType: "suv" }).total, 130);
});

test("surge pricing rises with occupancy", () => {
  assert.equal(demandMultiplier(0.2), 1);
  assert.equal(demandMultiplier(0.5), 1.1);
  assert.equal(demandMultiplier(0.8), 1.25);
  assert.equal(demandMultiplier(0.95), 1.4);
  const base = { pricePerHour: 100, startMs: noonIst, endMs: noonIst + HOUR };
  assert.ok(quote({ ...base, occupancyRatio: 0.95 }).total > quote({ ...base, occupancyRatio: 0 }).total);
});

test("peak hours cost more, late night costs less", () => {
  assert.equal(timeMultiplier(9), 1.2);
  assert.equal(timeMultiplier(18), 1.2);
  assert.equal(timeMultiplier(13), 1);
  assert.equal(timeMultiplier(23), 0.85);
  assert.equal(timeMultiplier(3), 0.85);
});

test("time-of-day uses the configured timezone (IST), not UTC", () => {
  // 03:30 UTC = 09:00 IST -> peak
  const peak = quote({ pricePerHour: 100, startMs: Date.UTC(2026, 0, 5, 3, 30), endMs: Date.UTC(2026, 0, 5, 4, 30), tzOffsetMin: 330 });
  assert.equal(peak.total, 120);
});

test("refund policy", () => {
  const now = Date.now();
  assert.equal(refundFor(200, now + 2 * HOUR, now), 200);      // >60 min before -> full
  assert.equal(refundFor(200, now + 30 * 60000, now), 100);    // <60 min before -> 50%
  assert.equal(refundFor(200, now - 5 * 60000, now), 0);       // already started -> none
});

test("overstay is billed per started half hour at 1.5x", () => {
  const end = noonIst;
  assert.equal(overstayFee({ pricePerHour: 40, endMs: end, outMs: end - 1 }), 0);
  assert.equal(overstayFee({ pricePerHour: 40, endMs: end, outMs: end + 1 }), 30);          // 1 block: 20*1.5
  assert.equal(overstayFee({ pricePerHour: 40, endMs: end, outMs: end + 31 * 60000 }), 60); // 2 blocks
});

test("occupancy labels", () => {
  assert.equal(occupancyStatus(0.1), "available");
  assert.equal(occupancyStatus(0.5), "moderate");
  assert.equal(occupancyStatus(0.8), "busy");
  assert.equal(occupancyStatus(1), "full");
});
