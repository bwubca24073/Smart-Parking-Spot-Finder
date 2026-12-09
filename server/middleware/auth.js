const jwt = require("jsonwebtoken");
const { env } = require("../config/env");
const { unauthorized, forbidden } = require("../lib/errors");

/** Requires a valid access token: Authorization: Bearer <jwt> */
function authenticate(req, _res, next) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) throw unauthorized("Access denied. No token provided.");
  try {
    const p = jwt.verify(h.slice(7), env.JWT_SECRET, { algorithms: ["HS256"] });
    req.user = { id: p.sub, role: p.role, email: p.email };
    next();
  } catch {
    throw unauthorized("Invalid or expired token");
  }
}

/** Role-based access control. Always use after authenticate. */
const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) throw forbidden("Admin access required");
  next();
};

module.exports = { authenticate, requireRole };
