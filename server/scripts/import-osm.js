const mongoose = require("mongoose");
const { env } = require("../config/env");
const connectDB = require("../config/db");
const Parking = require("../models/Parking");
const { importOpenStreetMapParking } = require("../lib/overpass");

const latitude = Number(process.env.OSM_LAT || 22.5726);
const longitude = Number(process.env.OSM_LNG || 88.3639);
const radius = Number(process.env.OSM_RADIUS || 5000);

async function main() {
  if (!env.MONGO_URI) throw new Error("MONGO_URI is not set");
  await connectDB();
  const items = await importOpenStreetMapParking({ latitude, longitude, radius });
  for (const item of items) await Parking.findOneAndUpdate({ osmId: item.osmId }, { $set: item }, { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true });
  console.log(`Imported ${items.length} OpenStreetMap parking facilities near ${latitude},${longitude}`);
  await mongoose.disconnect();
}

main().catch(async (error) => { console.error("OSM import failed:", error.message); await mongoose.disconnect().catch(() => {}); process.exit(1); });
