const Parking = require("../models/Parking");
const { liveStatus } = require("./availability");
const { broadcast } = require("./sse");

/** push a lot's fresh live numbers to every connected browser */
async function broadcastLot(parkingId) {
  try {
    const p = await Parking.findById(parkingId);
    if (!p) return;
    const live = (await liveStatus([p])).get(String(p._id));
    broadcast("lot", { parkingId: String(p._id), ...live });
  } catch (e) {
    console.error("broadcast failed:", e.message);
  }
}

module.exports = { broadcastLot };
