const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL;

export async function createTripShare({ rideId, sharerId, sharees }) {
  const res = await fetch(`${API_BASE}/api/tripshares`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rideId, sharerId, sharees })
  });
  if (!res.ok) {
    throw new Error("Unable to create TripShare");
  }
  return res.json();
}

export async function revokeTripShare(id, actorId) {
  const res = await fetch(`${API_BASE}/api/tripshares/${id}/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actorId })
  });
  if (!res.ok) throw new Error("Unable to revoke share");
  return res.json();
}
