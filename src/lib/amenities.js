import { FaVideo, FaUserShield, FaLightbulb, FaDoorClosed, FaWarehouse, FaChargingStation, FaWheelchair } from "react-icons/fa";

export const AMENITY_ITEMS = [
  ["cctv", "CCTV", FaVideo], ["guard", "Security guard", FaUserShield], ["lighting", "Well lit", FaLightbulb],
  ["barrier", "Controlled entry", FaDoorClosed], ["covered", "Covered", FaWarehouse],
  ["evCharging", "EV charging", FaChargingStation], ["disabledAccess", "Accessible", FaWheelchair],
];

export const safetyLabel = (s) => (s >= 85 ? "Excellent" : s >= 60 ? "Good" : s >= 30 ? "Basic" : "Minimal");
