// Place search through OpenStreetMap's Nominatim service (free, no key).
// Its usage policy allows about one request a second, so we only search on demand.
const ENDPOINT = "https://nominatim.openstreetmap.org/search";

/** @returns {Promise<Array<{label: string, lat: number, lon: number}>>} */
export async function searchPlace(query) {
  const url = `${ENDPOINT}?format=jsonv2&limit=8&addressdetails=0&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const rows = await res.json();
  return rows.map((r) => ({ label: r.display_name, lat: Number(r.lat), lon: Number(r.lon) }));
}
