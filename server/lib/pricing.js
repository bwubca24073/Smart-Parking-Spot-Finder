// Pure functions (no DB) so they are easy to unit-test and to explain in a viva.
const { bucketsForRange, bucketStartMs, BUCKET_MS } = require("./buckets");

const VEHICLE_MULTIPLIER = { bike: 0.5, car: 1, suv: 1.3 };
const VEHICLE_TYPES = Object.keys(VEHICLE_MULTIPLIER);

/** local hour (0-23) for a UTC timestamp at a fixed UTC offset */
function localHour(ms, tzOffsetMin) {
  return new Date(ms + tzOffsetMin * 60000).getUTCHours();
}

/** time-of-day demand: office rush hours cost more, late night costs less */
function timeMultiplier(hour) {
  if ((hour >= 8 && hour < 11) || (hour >= 17 && hour < 21)) return 1.2;
  if (hour >= 22 || hour < 6) return 0.85;
  return 1;
}

/** surge pricing: the fuller the lot is for the requested window, the more it costs */
function demandMultiplier(occupancyRatio) {
  if (occupancyRatio >= 0.9) return 1.4;
  if (occupancyRatio >= 0.75) return 1.25;
  if (occupancyRatio >= 0.5) return 1.1;
  return 1;
}

function quote({ pricePerHour, startMs, endMs, vehicleType = "car", occupancyRatio = 0, tzOffsetMin = 330 }) {
  const vMult = VEHICLE_MULTIPLIER[vehicleType] ?? 1;
  const dMult = demandMultiplier(occupancyRatio);
  const buckets = bucketsForRange(startMs, endMs);
  let base = 0;
  for (const b of buckets) {
    const h = localHour(bucketStartMs(b), tzOffsetMin);
    base += (pricePerHour / 2) * timeMultiplier(h);
  }
  const total = Math.max(1, Math.round(base * vMult * dMult));
  const hours = (endMs - startMs) / 3600000;
  return {
    hours,
    baseRate: pricePerHour,
    vehicleMultiplier: vMult,
    demandMultiplier: dMult,
    timeAdjustedBase: Math.round(base),
    total,
    effectiveHourly: Math.round(total / hours),
  };
}

/** 100% refund if cancelled >=60 min before start, 50% before start, 0% after */
function refundFor(total, startMs, nowMs) {
  const minsBefore = (startMs - nowMs) / 60000;
  if (minsBefore >= 60) return total;
  if (minsBefore > 0) return Math.round(total * 0.5);
  return 0;
}

/** staying past the booked end is billed at 1.5x per started half hour */
function overstayFee({ pricePerHour, vehicleType = "car", endMs, outMs }) {
  if (outMs <= endMs) return 0;
  const blocks = Math.ceil((outMs - endMs) / BUCKET_MS);
  const vMult = VEHICLE_MULTIPLIER[vehicleType] ?? 1;
  return Math.round(blocks * (pricePerHour / 2) * 1.5 * vMult);
}

function occupancyStatus(ratio) {
  if (ratio >= 0.95) return "full";
  if (ratio >= 0.75) return "busy";
  if (ratio >= 0.4) return "moderate";
  return "available";
}

module.exports = {
  VEHICLE_MULTIPLIER, VEHICLE_TYPES, localHour, timeMultiplier, demandMultiplier,
  quote, refundFor, overstayFee, occupancyStatus,
};
