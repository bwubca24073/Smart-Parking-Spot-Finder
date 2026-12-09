<<<<<<< HEAD
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const bookingRoutes = require("./routes/bookingRoutes");
const connectDB = require("./config/db");
const favoriteRoutes = require("./routes/favoriteRoutes");
const authRoutes = require("./routes/authRoutes");
const parkingRoutes = require("./routes/parkingRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
// Connect MongoDB
connectDB();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/parking", parkingRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.get("/", (req, res) => {
  res.send("🚗 ParkPilot Backend Running Successfully");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
=======
const { env, validateEnv } = require("./config/env");
const connectDB = require("./config/db");
const { buildApp } = require("./app");
const { runMaintenance } = require("./routes/bookings");

async function main() {
  validateEnv();
  await connectDB();
  // make sure unique/TTL indexes exist before taking traffic (they guarantee no double-booking)
  await Promise.all(Object.values(require("mongoose").models).map((m) => m.init()));

  const app = buildApp();
  const server = app.listen(env.PORT, () => console.log(`🚀 ParkPilot API on http://localhost:${env.PORT}  (${env.NODE_ENV})`));

  const timer = setInterval(() => runMaintenance().catch((e) => console.error("maintenance:", e.message)), 60 * 1000);
  const shutdown = () => { clearInterval(timer); server.close(() => process.exit(0)); };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((e) => {
  console.error("❌ Failed to start:", e.message);
  process.exit(1);
});
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
