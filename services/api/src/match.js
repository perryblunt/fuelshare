// Lightweight route similarity approximation for MVP.
// In production, this should combine polyline similarity + time windows + historical reliability score.
export function routeSimilarity(routeA, routeB) {
  const pointA = routeA?.startGeo;
  const pointB = routeB?.startGeo;
  const endA = routeA?.endGeo;
  const endB = routeB?.endGeo;
  if (!pointA || !pointB || !endA || !endB) return 0;

  const startDist = distanceKm(pointA.lat, pointA.lng, pointB.lat, pointB.lng);
  const endDist = distanceKm(endA.lat, endA.lng, endB.lat, endB.lng);
  const avg = (startDist + endDist) / 2;
  return Math.max(0, 100 - avg * 12);
}

function distanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
