const path = require("path");
const dotenv = require("dotenv");

// Support both the documented server/.env location and the root .env used by this workspace.
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env"), override: false });

const num = (v, d) => (v !== undefined && v !== "" && !Number.isNaN(Number(v)) ? Number(v) : d);

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: num(process.env.PORT, 5000),
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  CLIENT_ORIGIN: (process.env.CLIENT_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  ACCESS_TTL: process.env.ACCESS_TTL || "15m",
  REFRESH_TTL_DAYS: num(process.env.REFRESH_TTL_DAYS, 7),
  COOKIE_SAMESITE: (process.env.COOKIE_SAMESITE || "lax").toLowerCase(), // use "none" when API & client are on different sites
  IOT_API_KEY: process.env.IOT_API_KEY,
  TZ_OFFSET_MIN: num(process.env.TZ_OFFSET_MIN, 330), // IST by default; used for peak-hour pricing & charts
  BCRYPT_ROUNDS: num(process.env.BCRYPT_ROUNDS, 12),
  AUTH_RATE_LIMIT: num(process.env.AUTH_RATE_LIMIT, 20), // per 15 min per IP
  API_RATE_LIMIT: num(process.env.API_RATE_LIMIT, 600), // per 15 min per IP
  NOSHOW_GRACE_MIN: num(process.env.NOSHOW_GRACE_MIN, 30),
  TRUST_PROXY: process.env.TRUST_PROXY, // e.g. "1" behind Render/Nginx
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
};
env.isProd = env.NODE_ENV === "production";
env.COOKIE_SECURE = env.isProd || env.COOKIE_SAMESITE === "none";

function validateEnv() {
  const problems = [];
  if (!env.MONGO_URI) problems.push("MONGO_URI is not set");
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32)
    problems.push("JWT_SECRET must be set and at least 32 characters (try: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\")");
  if (problems.length) {
    throw new Error("Invalid environment configuration:\n - " + problems.join("\n - "));
  }
}

module.exports = { env, validateEnv };
