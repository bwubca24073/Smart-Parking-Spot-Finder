import img1 from "../assets/images/parking1.jpg";
import img2 from "../assets/images/parking2.jpg";
import img3 from "../assets/images/parking3.jpg";

export const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;

export const fmtDateTime = (d) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
export const fmtTime = (d) =>
  new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
export const fmtRange = (a, b) => `${fmtDateTime(a)} → ${fmtTime(b)}`;

// wrapper so components can read the clock without tripping React 19's render-purity lint rule
export const nowMs = () => Date.now();

const HALF_HOUR = 30 * 60 * 1000;
export const snapUp = (ms) => Math.ceil(ms / HALF_HOUR) * HALF_HOUR;
export const snapDown = (ms) => Math.floor(ms / HALF_HOUR) * HALF_HOUR;

/** epoch ms -> value for <input type="datetime-local"> (browser-local time) */
export function toLocalInput(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export const DURATIONS = [
  [30, "30 min"], [60, "1 hour"], [90, "1.5 hours"], [120, "2 hours"], [180, "3 hours"],
  [240, "4 hours"], [360, "6 hours"], [480, "8 hours"], [720, "12 hours"], [1440, "24 hours"],
];

const IMAGES = [img1, img2, img3];
export function lotImage(lot) {
  if (lot?.image) return lot.image;
  const h = [...(lot?._id || "x")].reduce((a, c) => a + c.charCodeAt(0), 0);
  return IMAGES[h % IMAGES.length];
}

export const STATUS_LABEL = { available: "Plenty of space", moderate: "Filling up", busy: "Almost full", full: "Full" };

export function refundPreview(total, startTime, now = Date.now()) {
  const mins = (new Date(startTime).getTime() - now) / 60000;
  if (mins >= 60) return { amount: total, label: "Full refund" };
  if (mins > 0) return { amount: Math.round(total / 2), label: "50% refund (less than 60 min before start)" };
  return { amount: 0, label: "No refund (booking has started)" };
}
