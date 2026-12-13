/**
 * Convert degrees to radians.
 */
const toRad = (deg) => (deg * Math.PI) / 180;

/**
 * Calculate Haversine distance in kilometers between two GeoJSON [lng, lat] pairs.
 * @param {[number, number]} coordsA - [lng, lat]
 * @param {[number, number]} coordsB - [lng, lat]
 * @returns {number} Distance in km rounded to 1 decimal place
 */
export const calculateDistanceKm = (coordsA, coordsB) => {
  if (!Array.isArray(coordsA) || !Array.isArray(coordsB)) return 0;
  const [lng1, lat1] = coordsA;
  const [lng2, lat2] = coordsB;

  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
};

/**
 * Extract an approximate locality/area from a full address without revealing
 * exact street/house numbers prior to order acceptance.
 * @param {string} address
 * @returns {string}
 */
export const extractApproximateArea = (address) => {
  if (!address || typeof address !== 'string') return 'Nearby area';
  const parts = address
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    return parts[0]?.replace(/^\d+[\w\s/-]*\s+/, '') || 'Nearby area';
  }
  return parts.slice(-2).join(', ');
};
