const Parking = require("../models/Parking");

// Minimal bootstrap data keeps a fresh demo database usable even when the
// optional seed command has not been run. These are demo facilities, not live
// claims about current occupancy.
const DEMO_LOTS = [
  { name: "ParkPilot City Centre Demo", address: "Sector V, Salt Lake, Kolkata", pricePerHour: 40, totalSlots: 80, latitude: 22.5867, longitude: 88.4171, source: "demo", description: "ParkPilot demo facility. Availability is simulated.", amenities: { cctv: true, guard: true, lighting: true, covered: true } },
  { name: "ParkPilot Park Street Demo", address: "Park Street, Kolkata", pricePerHour: 60, totalSlots: 60, latitude: 22.5524, longitude: 88.3516, source: "demo", description: "ParkPilot demo facility. Availability is simulated.", amenities: { cctv: true, guard: true, lighting: true, barrier: true } },
  { name: "ParkPilot Esplanade Demo", address: "Esplanade, Kolkata", pricePerHour: 50, totalSlots: 50, latitude: 22.5645, longitude: 88.351, source: "demo", description: "ParkPilot demo facility. Availability is simulated.", amenities: { cctv: true, guard: true, lighting: true } },
];

async function ensureDemoParking() {
  if (await Parking.exists({})) return false;
  await Parking.insertMany(DEMO_LOTS);
  console.log(`Bootstrapped ${DEMO_LOTS.length} ParkPilot demo parking facilities`);
  return true;
}

module.exports = { ensureDemoParking };
