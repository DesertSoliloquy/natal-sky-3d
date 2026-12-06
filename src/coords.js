// Read a latitude or longitude typed in any common form:
//   28.6084   -80.6043   28N36   80W36   28°36'N   80° 36' W   28 36 30 N
/**
 * @param {string} text
 * @param {"lat"|"lon"} kind
 * @returns {number|null} decimal degrees, or null when it cannot be read
 */
export function parseCoord(text, kind) {
  const s = String(text).trim().toUpperCase();
  if (!s) return null;
  const max = kind === "lat" ? 90 : 180;
  const okHemis = kind === "lat" ? "NS" : "EW";

  // Plain decimal number.
  if (/^[+-]?\d+(\.\d+)?$/.test(s)) {
    const v = Number(s);
    return Math.abs(v) <= max ? v : null;
  }

  // Compact astrological form: 28N36, 80W36, 28N36'30.
  let m = s.match(/^(\d{1,3})\s*([NSEW])\s*(\d{1,2})(?:\D+(\d{1,2}(?:\.\d+)?))?\D*$/);
  let deg, min, sec, hemi;
  if (m) {
    [, deg, hemi, min, sec] = m;
  } else {
    // Degrees, minutes, seconds with any separators, hemisphere letter first or last.
    m = s.match(/^([NSEW])?\s*([+-]?\d{1,3}(?:\.\d+)?)(?:[^\d.]+(\d{1,2}(?:\.\d+)?))?(?:[^\d.]+(\d{1,2}(?:\.\d+)?))?[^\dNSEW]*([NSEW])?$/);
    if (!m) return null;
    hemi = m[1] || m[5];
    [deg, min, sec] = [m[2], m[3], m[4]];
  }
  if (hemi && !okHemis.includes(hemi)) return null;
  let v = Math.abs(Number(deg)) + Number(min || 0) / 60 + Number(sec || 0) / 3600;
  if (String(deg).startsWith("-") || hemi === "S" || hemi === "W") v = -v;
  return Math.abs(v) <= max ? v : null;
}
