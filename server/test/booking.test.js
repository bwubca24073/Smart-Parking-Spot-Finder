const test = require("node:test");
const assert = require("node:assert/strict");
const h = require("./helpers");
const Booking = require("../models/Booking");
const SlotLock = require("../models/SlotLock");
const Parking = require("../models/Parking");
const { runMaintenance } = require("../routes/bookings");

test.before(h.start);
test.after(h.stop);

const book = (u, lot, over = {}) =>
  h.api("POST", "/api/bookings", {
    token: u.token,
    body: { parkingId: String(lot._id), startTime: h.nextSlotStart(), durationMinutes: 60, vehicleNumber: h.nextPlate(), vehicleType: "car", paymentMethod: "upi", ...over },
  });

test("parking management is admin-only", async () => {
  const lot = { name: "New Lot", address: "Somewhere 1", pricePerHour: 30, totalSlots: 10, latitude: 22.5, longitude: 88.3, amenities: { cctv: true, guard: true, lighting: true, barrier: true } };
  assert.equal((await h.api("POST", "/api/parking", { body: lot })).status, 401);
  const user = await h.makeUser();
  assert.equal((await h.api("POST", "/api/parking", { token: user.token, body: lot })).status, 403);
  const admin = await h.makeUser({ role: "admin" });
  const r = await h.api("POST", "/api/parking", { token: admin.token, body: lot });
  assert.equal(r.status, 201);
  assert.equal(r.body.safetyScore, 100);
  assert.equal((await h.api("DELETE", `/api/parking/${r.body._id}`, { token: user.token })).status, 403);
  assert.equal((await h.api("PUT", `/api/parking/${r.body._id}`, { token: user.token, body: lot })).status, 403);
});

test("booking assigns a slot, prices it and decreases availability", async () => {
  const lot = await h.makeLot({ totalSlots: 3 });
  const u = await h.makeUser();
  const r = await book(u, lot);
  assert.equal(r.status, 201);
  assert.equal(r.body.slotNumber, 1);
  assert.equal(r.body.status, "Confirmed");
  assert.match(r.body.code, /^[A-HJ-NP-Z2-9]{8}$/);
  assert.ok(r.body.totalPrice > 0);

  const detail = await h.api("GET", `/api/parking/${lot._id}?start=${r.body.startTime ? new Date(r.body.startTime).getTime() : 0}&duration=60`);
  assert.equal(detail.body.window.free, 2);
  assert.deepEqual(detail.body.window.takenSlots, [1]);
});

test("booking honors a selected slot and rejects it after it is taken", async () => {
  const lot = await h.makeLot({ totalSlots: 3 });
  const first = await h.makeUser();
  const second = await h.makeUser();
  const selected = await book(first, lot, { slotNumber: 3 });
  assert.equal(selected.status, 201);
  assert.equal(selected.body.slotNumber, 3);
  const conflict = await book(second, lot, { slotNumber: 3 });
  assert.equal(conflict.status, 409);
});

test("validation: past, unaligned, too far ahead, bad plate, bad duration", async () => {
  const lot = await h.makeLot();
  const u = await h.makeUser();
  assert.equal((await book(u, lot, { startTime: Date.now() - 3 * 3600000 })).status, 400);
  assert.equal((await book(u, lot, { startTime: h.nextSlotStart() + 12345 })).status, 400);
  assert.equal((await book(u, lot, { startTime: Date.now() + 30 * 86400000 })).status, 400);
  assert.equal((await book(u, lot, { vehicleNumber: "!!" })).status, 400);
  assert.equal((await book(u, lot, { durationMinutes: 45 })).status, 400);
  assert.equal((await book(u, lot, { durationMinutes: 99999 })).status, 400);
  assert.equal((await h.api("POST", "/api/bookings", { body: {} })).status, 401);
});

test("RACE: 8 people fight for the last slot -> exactly one wins, no double booking", async () => {
  const lot = await h.makeLot({ totalSlots: 1 });
  const users = await Promise.all(Array.from({ length: 8 }, () => h.makeUser()));
  const start = h.nextSlotStart(4);
  const results = await Promise.all(users.map((u) => book(u, lot, { startTime: start })));
  const ok = results.filter((r) => r.status === 201);
  const conflicts = results.filter((r) => r.status === 409);
  assert.equal(ok.length, 1, `expected 1 success, got ${ok.length}`);
  assert.equal(conflicts.length, 7);
  assert.equal(await Booking.countDocuments({ parking: lot._id, status: "Confirmed" }), 1);
  assert.equal(await SlotLock.countDocuments({ parking: lot._id, slotNumber: 1 }), 2); // 60 min = 2 buckets
});

test("RACE: 10 people, 4 slots -> exactly 4 win, each with a different slot", async () => {
  const lot = await h.makeLot({ totalSlots: 4 });
  const users = await Promise.all(Array.from({ length: 10 }, () => h.makeUser()));
  const start = h.nextSlotStart(6);
  const results = await Promise.all(users.map((u) => book(u, lot, { startTime: start })));
  const ok = results.filter((r) => r.status === 201);
  assert.equal(ok.length, 4);
  assert.equal(new Set(ok.map((r) => r.body.slotNumber)).size, 4);
});

test("overlapping windows conflict, adjacent windows do not", async () => {
  const lot = await h.makeLot({ totalSlots: 1 });
  const a = await h.makeUser(), b = await h.makeUser(), c = await h.makeUser();
  const s = h.nextSlotStart(8);
  assert.equal((await book(a, lot, { startTime: s, durationMinutes: 60 })).status, 201);
  assert.equal((await book(b, lot, { startTime: s + h.BUCKET_MS, durationMinutes: 60 })).status, 409); // overlaps 2nd half
  assert.equal((await book(c, lot, { startTime: s + 2 * h.BUCKET_MS, durationMinutes: 60 })).status, 201); // starts exactly when a ends
});

test("the same vehicle can't hold two overlapping bookings", async () => {
  const lot = await h.makeLot({ totalSlots: 5 });
  const u = await h.makeUser();
  const s = h.nextSlotStart(10);
  assert.equal((await book(u, lot, { startTime: s, vehicleNumber: "WB01ZZ9999" })).status, 201);
  assert.equal((await book(u, lot, { startTime: s, vehicleNumber: "wb 01-zz 9999" })).status, 409); // normalised plate
});

test("cancel: only the owner (or admin); refund policy; slot is freed", async () => {
  const lot = await h.makeLot({ totalSlots: 1 });
  const owner = await h.makeUser(), other = await h.makeUser(), admin = await h.makeUser({ role: "admin" });
  const s = h.nextSlotStart(12); // > 60 min away -> full refund
  const bk = (await book(owner, lot, { startTime: s })).body;

  assert.equal((await h.api("PUT", `/api/bookings/${bk._id}/cancel`, { token: other.token })).status, 403);
  assert.equal((await h.api("GET", `/api/bookings/${bk._id}`, { token: other.token })).status, 403);
  assert.equal((await h.api("GET", `/api/bookings/${bk._id}`, { token: admin.token })).status, 200);

  const c = await h.api("PUT", `/api/bookings/${bk._id}/cancel`, { token: owner.token });
  assert.equal(c.status, 200);
  assert.equal(c.body.refundAmount, bk.totalPrice);
  assert.equal((await h.api("PUT", `/api/bookings/${bk._id}/cancel`, { token: owner.token })).status, 400); // already cancelled
  assert.equal((await book(other, lot, { startTime: s })).status, 201); // slot is free again
});

test("check-in / check-out by an admin, with overstay fee", async () => {
  const lot = await h.makeLot({ totalSlots: 2, pricePerHour: 40 });
  const u = await h.makeUser(), admin = await h.makeUser({ role: "admin" });
  const far = (await book(u, lot, { startTime: h.nextSlotStart(20) })).body;
  const now = (await book(u, lot, { startTime: Math.floor(Date.now() / h.BUCKET_MS) * h.BUCKET_MS, durationMinutes: 30 })).body;

  assert.equal((await h.api("POST", "/api/admin/bookings/check-in", { token: u.token, body: { code: now.code } })).status, 403);
  assert.equal((await h.api("POST", "/api/admin/bookings/check-in", { token: admin.token, body: { code: far.code } })).status, 400); // too early
  assert.equal((await h.api("POST", "/api/admin/bookings/check-in", { token: admin.token, body: { code: "ZZZZZZZZ" } })).status, 404);

  const ci = await h.api("POST", "/api/admin/bookings/check-in", { token: admin.token, body: { code: now.code } });
  assert.equal(ci.status, 200);
  assert.equal(ci.body.status, "CheckedIn");
  assert.equal((await h.api("POST", "/api/admin/bookings/check-in", { token: admin.token, body: { code: now.code } })).status, 400);

  const live = await h.api("GET", `/api/parking/${lot._id}`);
  assert.ok(live.body.live.occupied >= 1);

  // pretend the car overstayed by 40 minutes
  await Booking.updateOne({ _id: now._id }, { endTime: new Date(Date.now() - 40 * 60000) });
  const co = await h.api("POST", "/api/admin/bookings/check-out", { token: admin.token, body: { code: now.code } });
  assert.equal(co.status, 200);
  assert.equal(co.body.status, "Completed");
  assert.equal(co.body.overstayFee, 60); // 2 started half-hours * 20 * 1.5
});

test("no-show job releases the slot and marks the booking", async () => {
  const lot = await h.makeLot({ totalSlots: 1 });
  const u = await h.makeUser();
  const s = Math.floor(Date.now() / h.BUCKET_MS) * h.BUCKET_MS;
  const bk = (await book(u, lot, { startTime: s, durationMinutes: 120 })).body;
  await Booking.updateOne({ _id: bk._id }, { startTime: new Date(Date.now() - 3 * 3600000), endTime: new Date(Date.now() + 3600000) });
  assert.equal(await runMaintenance(), 1);
  assert.equal((await Booking.findById(bk._id)).status, "NoShow");
});

test("IoT telemetry needs the device key and updates live occupancy", async () => {
  const lot = await h.makeLot({ totalSlots: 10 });
  const body = { parkingId: String(lot._id), occupied: 7 };
  assert.equal((await h.api("POST", "/api/iot/telemetry", { body })).status, 401);
  assert.equal((await h.api("POST", "/api/iot/telemetry", { body, headers: { "x-api-key": "wrong" } })).status, 401);
  assert.equal((await h.api("POST", "/api/iot/telemetry", { body: { ...body, occupied: -1 }, headers: { "x-api-key": "test-iot-key" } })).status, 400);
  assert.equal((await h.api("POST", "/api/iot/telemetry", { body, headers: { "x-api-key": "test-iot-key" } })).status, 200);
  const d = await h.api("GET", `/api/parking/${lot._id}`);
  assert.equal(d.body.live.occupied, 7);
  assert.equal(d.body.live.free, 3);
  assert.equal(d.body.live.sensorsOnline, true);
  await Parking.updateOne({ _id: lot._id }, { sensorOccupied: 0 });
});

test("smart search ranks and filters; surge pricing shows when lot fills", async () => {
  await Parking.deleteMany({});
  const cheapUnsafe = await h.makeLot({ name: "Cheap", pricePerHour: 10, totalSlots: 20, amenities: {}, latitude: 22.60, longitude: 88.40 });
  await h.makeLot({ name: "Safe", pricePerHour: 40, totalSlots: 20, amenities: { cctv: true, guard: true, lighting: true, barrier: true }, latitude: 22.57, longitude: 88.36 });
  await h.makeLot({ name: "Tiny", pricePerHour: 20, totalSlots: 1, latitude: 22.58, longitude: 88.37 });

  let r = await h.api("GET", "/api/parking?lat=22.57&lng=88.36&sort=smart");
  assert.equal(r.status, 200);
  assert.equal(r.body.length, 3);
  assert.ok(r.body.every((l) => typeof l.smartScore === "number" && l.live && l.window));
  assert.ok(r.body[0].smartScore >= r.body[1].smartScore);
  assert.equal(r.body[0].recommended, true);

  r = await h.api("GET", "/api/parking?sort=price");
  assert.equal(r.body[0].name, "Cheap");
  r = await h.api("GET", "/api/parking?features=cctv,guard");
  assert.deepEqual(r.body.map((l) => l.name).sort(), ["Safe", "Tiny"]);
  r = await h.api("GET", "/api/parking?maxPrice=15");
  assert.deepEqual(r.body.map((l) => l.name), ["Cheap"]);
  r = await h.api("GET", "/api/parking?q=ch");
  assert.equal(r.body[0].name, "Cheap");
  assert.equal((await h.api("GET", "/api/parking?sort=hacker")).status, 400);
  // operator-injection attempts have no effect: the full list comes back unfiltered, and regex chars are escaped
  assert.equal((await h.api("GET", "/api/parking?q[$ne]=x")).body.length, 3);
  assert.equal((await h.api("GET", "/api/parking?q=.*")).body.length, 0);

  // fill "Tiny" for the next hour -> it should report 0 free and not be bookable
  const u = await h.makeUser();
  const tiny = await Parking.findOne({ name: "Tiny" });
  const s = h.nextSlotStart(1);
  await book(u, tiny, { startTime: s });
  r = await h.api("GET", `/api/parking?start=${s}&duration=60`);
  const t = r.body.find((l) => l.name === "Tiny");
  assert.equal(t.window.free, 0);
  assert.equal(t.bookable, false);
  assert.ok(cheapUnsafe);
});

test("favorites are per-user and idempotent", async () => {
  const lot = await h.makeLot();
  const a = await h.makeUser(), b = await h.makeUser();
  await h.api("POST", "/api/favorites", { token: a.token, body: { parkingId: String(lot._id) } });
  await h.api("POST", "/api/favorites", { token: a.token, body: { parkingId: String(lot._id) } });
  assert.equal((await h.api("GET", "/api/favorites", { token: a.token })).body.length, 1);
  assert.equal((await h.api("GET", "/api/favorites", { token: b.token })).body.length, 0);
  await h.api("DELETE", `/api/favorites/${lot._id}`, { token: b.token }); // b can't delete a's favourite
  assert.equal((await h.api("GET", "/api/favorites", { token: a.token })).body.length, 1);
  assert.equal((await h.api("POST", "/api/favorites", { token: a.token, body: { parkingId: "123" } })).status, 400);
});

test("analytics: driver sees own stats, admin dashboard is admin-only", async () => {
  const u = await h.makeUser(), admin = await h.makeUser({ role: "admin" });
  const me = await h.api("GET", "/api/analytics/me", { token: u.token });
  assert.equal(me.status, 200);
  assert.ok("totals" in me.body && "spendByMonth" in me.body);
  assert.equal((await h.api("GET", "/api/analytics/admin", { token: u.token })).status, 403);
  const a = await h.api("GET", "/api/analytics/admin", { token: admin.token });
  assert.equal(a.status, 200);
  assert.equal(a.body.revenueByDay.length, 14);
  assert.equal(a.body.bookingsByHour.length, 24);
  assert.equal((await h.api("GET", "/api/admin/audit", { token: u.token })).status, 403);
  assert.equal((await h.api("GET", "/api/admin/audit", { token: admin.token })).status, 200);
});

test("security headers and error hygiene", async () => {
  const r = await h.api("GET", "/api/health");
  assert.equal(r.raw.headers.get("x-powered-by"), null);
  assert.ok(r.raw.headers.get("x-content-type-options"));
  const bad = await fetch(r.raw.url.replace("/api/health", "/api/auth/login"), { method: "POST", headers: { "Content-Type": "application/json" }, body: "{not json" });
  assert.equal(bad.status, 400);
  assert.ok(!(await bad.text()).includes("at "), "no stack traces");
  assert.equal((await h.api("GET", "/api/nope")).status, 404);
});

test("stale sensor data (older than 5 min) is ignored", async () => {
  const lot = await h.makeLot({ totalSlots: 10 });
  await Parking.updateOne({ _id: lot._id }, { sensorOccupied: 9, lastSensorUpdate: new Date(Date.now() - 10 * 60000) });
  const d = await h.api("GET", `/api/parking/${lot._id}`);
  assert.equal(d.body.live.occupied, 0);
  assert.equal(d.body.live.sensorsOnline, false);
});
