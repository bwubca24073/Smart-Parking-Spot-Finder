const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { env } = require("./config/env");
const { apiLimiter } = require("./middleware/rateLimiters");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const { addClient } = require("./lib/sse");

function buildApp() {
  const app = express();
  app.disable("x-powered-by");
  if (env.TRUST_PROXY) app.set("trust proxy", Number(env.TRUST_PROXY) || env.TRUST_PROXY);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        // allow no-origin requests (curl, IoT devices, tests) and our own front-end(s) only
        if (!origin || env.CLIENT_ORIGIN.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: "10kb" })); // small body limit: nothing here needs more
  app.use(cookieParser());
  app.use("/api", apiLimiter);

  app.get("/", (_req, res) => res.send("🚗 ParkPilot API is running"));
  app.get("/api/health", (_req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

  // live occupancy feed (Server-Sent Events)
  app.get("/api/stream", (req, res) => {
    res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    res.flushHeaders();
    res.write("retry: 3000\n\n");
    addClient(res);
  });

  app.use("/api/auth", require("./routes/auth"));
  app.use("/api/parking", require("./routes/parking"));
  app.use("/api/bookings", require("./routes/bookings"));
  app.use("/api/payments", require("./routes/payments"));
  app.use("/api/favorites", require("./routes/favorites"));
  app.use("/api/analytics", require("./routes/analytics"));
  app.use("/api/admin", require("./routes/admin"));
  app.use("/api/iot", require("./routes/iot"));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { buildApp };
