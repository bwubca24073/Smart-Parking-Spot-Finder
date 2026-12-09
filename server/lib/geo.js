const { getDistance } = require("geolib");
/** distance in km, 1 decimal */
function distanceKm(a, b) {
  return Math.round(getDistance(a, b) / 100) / 10;
}
module.exports = { distanceKm };
