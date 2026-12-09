/* Pretends to be the sensors of every parking lot (ultrasonic / camera gateways).
 * Posts to the same public IoT endpoint that real hardware would use.
 *   npm run simulate                  (every 5 s)
 *   INTERVAL=2 npm run simulate       (faster, good for demos)
 */
require("dotenv").config();
const API = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}`;
const KEY = process.env.IOT_API_KEY;
const INTERVAL = Number(process.env.INTERVAL || 5) * 1000;
if (!KEY) { console.error("IOT_API_KEY is not set in server/.env"); process.exit(1); }

const state = new Map();
const hourFactor = () => { const h = new Date().getHours(); return h >= 8 && h < 21 ? 0.65 : 0.25; }; // busier in the day

async function tick() {
  const lots = await (await fetch(`${API}/api/parking`)).json();
  for (const lot of lots) {
    const target = lot.totalSlots * hourFactor();
    let n = state.get(lot._id) ?? Math.round(target);
    n += Math.round((target - n) * 0.15 + (Math.random() * 4 - 2)); // drift toward target with noise
    n = Math.max(0, Math.min(lot.totalSlots, n));
    state.set(lot._id, n);
    const r = await fetch(`${API}/api/iot/telemetry`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": KEY },
      body: JSON.stringify({ parkingId: lot._id, occupied: n }),
    });
    console.log(`${new Date().toLocaleTimeString()}  ${lot.name.padEnd(32)} ${String(n).padStart(3)}/${lot.totalSlots}  ${r.ok ? "ok" : "HTTP " + r.status}`);
  }
}
console.log(`📡 IoT simulator -> ${API} every ${INTERVAL / 1000}s (Ctrl+C to stop)`);
tick().catch(console.error);
setInterval(() => tick().catch((e) => console.error("tick failed:", e.message)), INTERVAL);
