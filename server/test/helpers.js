process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";
process.env.IOT_API_KEY = "test-iot-key";
process.env.BCRYPT_ROUNDS = "4";
process.env.AUTH_RATE_LIMIT = "10000";
process.env.API_RATE_LIMIT = "100000";
process.env.CLIENT_ORIGIN = "http://localhost:5173";

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { buildApp } = require("../app");
const User = require("../models/User");
const Parking = require("../models/Parking");

const URI = process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/parkpilot_test";
let server, base;

async function start() {
  await mongoose.connect(URI);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  server = buildApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
}
async function stop() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
}

/** tiny fetch wrapper: returns { status, body, cookie } */
async function api(method, path, { token, body, cookie, headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  const setCookie = res.headers.get("set-cookie");
  return { status: res.status, body: json, cookie: setCookie ? setCookie.split(";")[0] : null, raw: res };
}

let n = 0;
async function makeUser({ role = "user", password = "Passw0rd1" } = {}) {
  n += 1;
  const email = `u${n}_${Date.now()}@test.dev`;
  await User.create({ name: `User ${n}`, email, password: await bcrypt.hash(password, 4), role });
  const r = await api("POST", "/api/auth/login", { body: { email, password } });
  return { email, password, token: r.body.token, id: r.body.user.id, cookie: r.cookie };
}

async function makeLot(over = {}) {
  return Parking.create({
    name: "Test Lot", address: "1 Test Road", pricePerHour: 40, totalSlots: 3,
    latitude: 22.57, longitude: 88.36, amenities: { cctv: true, guard: true }, ...over,
  });
}

const { BUCKET_MS } = require("../lib/buckets");
const nextSlotStart = (offsetBuckets = 2) => Math.ceil(Date.now() / BUCKET_MS) * BUCKET_MS + offsetBuckets * BUCKET_MS;

let plate = 1000;
const nextPlate = () => `WB02AB${++plate}`;

module.exports = { start, stop, api, makeUser, makeLot, nextSlotStart, nextPlate, BUCKET_MS };
