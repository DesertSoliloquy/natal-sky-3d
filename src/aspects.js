// Aspects between points, with a colour for each kind.
// `orbScale` lets minor aspects use a smaller share of the orb slider.

export const ASPECTS = [
  { key: "conjunction", name: "Conjunction", angle: 0, glyph: "☌", color: "#ffd54a", orbScale: 1, major: true },
  { key: "opposition", name: "Opposition", angle: 180, glyph: "☍", color: "#ff4d5e", orbScale: 1, major: true },
  { key: "trine", name: "Trine", angle: 120, glyph: "△", color: "#3d8bff", orbScale: 1, major: true },
  { key: "square", name: "Square", angle: 90, glyph: "□", color: "#ff7a2f", orbScale: 1, major: true },
  { key: "sextile", name: "Sextile", angle: 60, glyph: "⚹", color: "#2fd38a", orbScale: 0.75, major: true },
  { key: "quincunx", name: "Quincunx", angle: 150, glyph: "⚻", color: "#c05cff", orbScale: 0.4, major: false },
  { key: "semisextile", name: "Semi-sextile", angle: 30, glyph: "⚺", color: "#9be564", orbScale: 0.3, major: false },
  { key: "semisquare", name: "Semi-square", angle: 45, glyph: "∠", color: "#ff9fb0", orbScale: 0.3, major: false },
  { key: "sesquiquadrate", name: "Sesquiquadrate", angle: 135, glyph: "⚼", color: "#ffb86b", orbScale: 0.3, major: false },
];

// Customary order from fastest to slowest. The faster body is the one that applies
// to the slower, so it is listed first. Points not named here sort after Pluto.
export const SPEED_ORDER = [
  "moon", "mercury", "venus", "sun", "mars", "ceres", "pallas", "juno", "vesta",
  "jupiter", "lilith", "node", "saturn", "chiron", "uranus", "neptune", "pluto",
  "asc", "mc", "vertex",
];
export const speedRank = (key) => {
  const i = SPEED_ORDER.indexOf(key);
  return i < 0 ? SPEED_ORDER.length : i;
};

/**
 * Is the aspect getting tighter? Moves each point forward a short time at its real
 * speed (negative when retrograde) and checks whether the orb shrinks. This copes with
 * retrograde motion, and with a fast body that is retrograde while a slow one is direct.
 */
export function isApplying(p, q, angle) {
  const dt = 0.01; // days
  const now = Math.abs(separation(p.lon, q.lon) - angle);
  const later = Math.abs(separation(p.lon + (p.speed || 0) * dt, q.lon + (q.speed || 0) * dt) - angle);
  return later < now;
}

/** Smallest angle between two longitudes, 0–180. */
export function separation(a, b) {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

/**
 * Find aspects between two lists of points.
 * Points may carry `speed` in degrees a day (negative when retrograde); points
 * without one are treated as fixed.
 * @param {Array<{key: string, lon: number, speed?: number}>} listA
 * @param {Array<{key: string, lon: number}>} listB  pass the same list to compare a chart with itself
 * @param {number} orb  the largest orb in degrees, for major aspects (minor ones use a share)
 * @param {Set<string>} enabled  aspect keys to look for
 * @param {(a, b) => boolean} [skip]  pairs to leave out
 * @param {{fixedOrb?: boolean}} [opts]  fixedOrb: use `orb` for every aspect kind (as for fixed stars)
 * @returns {Array<{a: string, b: string, aspect: object, exact: number, orb: number, strength: number, applying: boolean}>}
 */
export function findAspects(listA, listB, orb, enabled, skip, { fixedOrb = false } = {}) {
  const same = listA === listB;
  const out = [];
  for (let i = 0; i < listA.length; i++) {
    for (let j = same ? i + 1 : 0; j < listB.length; j++) {
      const p = listA[i];
      const q = listB[j];
      if (p.key === q.key && same) continue;
      if (skip && skip(p, q)) continue;
      const sep = separation(p.lon, q.lon);
      let best = null;
      for (const asp of ASPECTS) {
        if (!enabled.has(asp.key)) continue;
        const allowed = fixedOrb ? orb : orb * asp.orbScale;
        const off = Math.abs(sep - asp.angle);
        if (off <= allowed && (!best || off < best.orb)) best = { aspect: asp, orb: off, allowed };
      }
      if (best) {
        // Within one list, put the faster body first. Across two lists (sky to natal),
        // keep the moving sky body first.
        const [f, g] = same && speedRank(q.key) < speedRank(p.key) ? [q, p] : [p, q];
        out.push({
          a: f.key, b: g.key, aspect: best.aspect, exact: best.aspect.angle, orb: best.orb,
          strength: best.allowed > 0 ? 1 - best.orb / best.allowed : 1,
          applying: isApplying(p, q, best.aspect.angle),
        });
      }
    }
  }
  return out;
}
