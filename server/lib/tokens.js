const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const RefreshToken = require("../models/RefreshToken");
const { env } = require("../config/env");

const COOKIE = "pp_refresh";
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

function signAccess(user) {
  return jwt.sign({ sub: String(user._id), role: user.role, email: user.email }, env.JWT_SECRET, {
    expiresIn: env.ACCESS_TTL,
    algorithm: "HS256",
  });
}

function cookieOptions() {
  return {
    httpOnly: true,                     // JavaScript can't read it -> XSS can't steal it
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    path: "/api/auth",                  // only sent to auth endpoints
    maxAge: env.REFRESH_TTL_DAYS * 24 * 3600 * 1000,
  };
}

async function issueRefresh(res, req, userId, family = crypto.randomUUID()) {
  const raw = crypto.randomBytes(48).toString("base64url");
  await RefreshToken.create({
    user: userId,
    tokenHash: sha256(raw),
    family,
    expiresAt: new Date(Date.now() + env.REFRESH_TTL_DAYS * 24 * 3600 * 1000),
    userAgent: (req.get("user-agent") || "").slice(0, 200),
    ip: req.ip,
  });
  res.cookie(COOKIE, raw, cookieOptions());
  return { family };
}

function clearRefreshCookie(res) {
  res.clearCookie(COOKIE, cookieOptions());
}

module.exports = { COOKIE, sha256, signAccess, issueRefresh, clearRefreshCookie };
