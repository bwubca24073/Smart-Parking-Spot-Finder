const OVERPASS_ENDPOINT = "https://overpass-api.de/api/interpreter";
const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org/search";
const OVERPASS_TIMEOUT_MS = 8000;

const text = (tags = {}, ...keys) => keys.map((key) => tags[key]).find((value) => value && String(value).trim()) || "";
const numberOr = (value, fallback) => {
  const n = Number.parseInt(String(value || ""), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

function coordinates(element) {
  if (element.lat != null && element.lon != null) return [element.lat, element.lon];
  if (element.center?.lat != null && element.center?.lon != null) return [element.center.lat, element.center.lon];
  return [null, null];
}

function normalize(element) {
  const tags = element.tags || {};
  const [latitude, longitude] = coordinates(element);
  if (latitude == null || longitude == null) return null;
  const name = text(tags, "name", "official_name") || `OpenStreetMap parking ${element.id}`;
  const street = text(tags, "addr:street", "addr:place");
  const city = text(tags, "addr:city", "addr:district");
  return {
    name: name.slice(0, 80),
    address: [street, city].filter(Boolean).join(", ").slice(0, 200) || "Location from OpenStreetMap",
    description: "Location imported from OpenStreetMap. Availability shown here is demo data, not live sensor data.",
    pricePerHour: numberOr(tags.fee, 30),
    totalSlots: Math.min(2000, numberOr(tags.capacity, 40)),
    latitude, longitude, image: "", source: "openstreetmap", osmId: `${element.type}/${element.id}`,
    amenities: { covered: tags.covered === "yes", disabledAccess: tags.wheelchair === "yes" },
  };
}

async function importOpenStreetMapParking({ latitude, longitude, radius = 5000 }) {
  const query = `[out:json][timeout:25];(nwr["amenity"="parking"](around:${radius},${latitude},${longitude});nwr["parking"="multi-storey"](around:${radius},${latitude},${longitude}););out center tags;`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OVERPASS_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(OVERPASS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "ParkPilot-Demo/1.0" },
      body: new URLSearchParams({ data: query }),
      signal: controller.signal,
    });
  } finally { clearTimeout(timer); }
  if (!response.ok) throw new Error(`OpenStreetMap Overpass returned HTTP ${response.status}`);
  const data = await response.json();
  return [...new Map(data.elements.map(normalize).filter(Boolean).map((lot) => [lot.osmId, lot])).values()];
}

async function geocodeOpenStreetMap(query) {
  const response = await fetch(`${NOMINATIM_ENDPOINT}?${new URLSearchParams({ q: query, format: "jsonv2", limit: "1" })}`, {
    headers: { Accept: "application/json", "User-Agent": "ParkPilot-Demo/1.0" },
  });
  if (!response.ok) throw new Error(`OpenStreetMap geocoder returned HTTP ${response.status}`);
  const [place] = await response.json();
  return place ? { latitude: Number(place.lat), longitude: Number(place.lon), displayName: place.display_name } : null;
}

module.exports = { importOpenStreetMapParking, geocodeOpenStreetMap };
