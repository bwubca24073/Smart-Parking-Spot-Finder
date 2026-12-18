const AMENITIES = (index) => ({
  cctv: index % 2 === 0,
  guard: index % 3 !== 1,
  lighting: true,
  barrier: index % 4 !== 1,
  covered: index % 5 === 0,
  evCharging: index % 7 === 0,
  disabledAccess: index % 3 === 0,
});

const AREAS = [
  ["Malda Town", "Netaji Subhas Road", 25.0095, 88.1412],
  ["English Bazar", "Rabindra Avenue", 25.0101, 88.1451],
  ["Rathbari", "Rathbari Road", 25.0048, 88.1368],
  ["Gour Road", "Gour Road", 25.0186, 88.1456],
  ["Malda Medical College", "NH-34 Medical College Road", 24.9987, 88.1542],
  ["Station Road", "Station Road", 25.0092, 88.1329],
  ["Mokdumpur", "Mokdumpur Main Road", 24.9974, 88.1559],
  ["Sukanta More", "Sukanta More Road", 25.0252, 88.1328],
  ["Old Malda", "Old Malda Bypass Road", 25.0445, 88.1296],
  ["Kaliachak Road", "Kaliachak Road", 25.0018, 88.0814],
];

const KINDS = ["Central Plaza", "Market Square", "Transit Hub", "Community", "Business Centre", "Family Mall"];
const PRICES = [20, 25, 30, 35, 40, 50];
const CAPACITIES = [18, 28, 40, 55, 75, 110];

// Deterministic coordinates keep repeated seeds idempotent and place all lots
// around real Malda neighbourhoods instead of generating frontend-only cards.
const MALDA_DEMO_PARKING = AREAS.flatMap(([area, road, lat, lng], areaIndex) =>
  KINDS.map((kind, kindIndex) => {
    const index = areaIndex * KINDS.length + kindIndex;
    const latOffset = ((kindIndex % 3) - 1) * 0.0011 + areaIndex * 0.00008;
    const lngOffset = ((kindIndex % 2) ? 1 : -1) * 0.00085;
    return {
      name: `${area} ${kind} Parking`,
      address: `${road}, ${area}, Malda, West Bengal 732101`,
      description: `Demo parking facility near ${area}. Availability is simulated for ParkPilot demonstrations.`,
      pricePerHour: PRICES[(index + areaIndex) % PRICES.length],
      totalSlots: CAPACITIES[(index * 2 + areaIndex) % CAPACITIES.length],
      latitude: Number((lat + latOffset).toFixed(6)),
      longitude: Number((lng + lngOffset).toFixed(6)),
      source: "demo",
      amenities: AMENITIES(index),
    };
  })
);

module.exports = { MALDA_DEMO_PARKING };
