const { env, validateEnv } = require("./config/env");
const connectDB = require("./config/db");
const { buildApp } = require("./app");
const { runMaintenance } = require("./routes/bookings");
const { ensureDemoParking } = require("./lib/ensureDemoParking");

async function main() {
  validateEnv();
  await connectDB();

  await Promise.all(
    Object.values(require("mongoose").models).map((m) => m.init())
  );
  await ensureDemoParking();

  const app = buildApp();
  const server = app.listen(env.PORT, () => {
    console.log(
      `ParkPilot API running at http://localhost:${env.PORT} (${env.NODE_ENV})`
    );
  });

  const timer = setInterval(
    () => runMaintenance().catch((e) => console.error("maintenance:", e.message)),
    60 * 1000
  );

  const shutdown = () => {
    clearInterval(timer);
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((e) => {
  console.error("Failed to start:", e.message);
  process.exit(1);
});
