const rateLimit = require("express-rate-limit");
const { env } = require("../config/env");

const make = (limit, message, windowMs = 15 * 60 * 1000) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message },
  });

module.exports = {
  apiLimiter: make(env.API_RATE_LIMIT, "Too many requests. Please slow down."),
  authLimiter: make(env.AUTH_RATE_LIMIT, "Too many login attempts. Try again in 15 minutes."),
  iotLimiter: make(300, "Telemetry rate limit exceeded", 60 * 1000),
};
