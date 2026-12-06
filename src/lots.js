// Arabic Parts (Hermetic Lots).
// Each lot is  Ascendant + A − B.  When `reverse` is true, A and B swap in a
// night chart (Sun below the horizon). Positions are zodiac longitudes in degrees.
// Fixed degrees (like 19° Aries for the Exaltation lot) are given as numbers.

export const LOTS = [
  // The seven Hermetic lots (Paulus Alexandrinus).
  { key: "fortune", name: "Fortune", glyph: "⊗", a: "moon", b: "sun", reverse: true },
  { key: "spirit", name: "Spirit", glyph: "⌽", a: "sun", b: "moon", reverse: true },
  { key: "eros", name: "Eros (love, desire)", a: "venus", b: "spirit", reverse: true },
  { key: "necessity", name: "Necessity", a: "fortune", b: "mercury", reverse: true },
  { key: "courage", name: "Courage", a: "fortune", b: "mars", reverse: true },
  { key: "victory", name: "Victory", a: "jupiter", b: "spirit", reverse: true },
  { key: "nemesis", name: "Nemesis", a: "fortune", b: "saturn", reverse: true },
  // Family and relationships (Valens, Abu Ma'shar, Bonatti).
  { key: "marriage", name: "Marriage", a: "venus", b: "saturn", reverse: false },
  { key: "partner", name: "Partner (Marriage, women's)", a: "saturn", b: "venus", reverse: false },
  { key: "children", name: "Children", a: "saturn", b: "jupiter", reverse: true },
  { key: "father", name: "Father", a: "saturn", b: "sun", reverse: true },
  { key: "mother", name: "Mother", a: "moon", b: "venus", reverse: true },
  { key: "siblings", name: "Siblings", a: "jupiter", b: "saturn", reverse: false },
  { key: "friends", name: "Friends", a: "moon", b: "mercury", reverse: false },
  // Status: the Lot of Exaltation, used for authority and rank.
  // Day: Asc + 19° Aries − Sun.  Night: Asc + 3° Taurus − Moon.
  { key: "authority", name: "Authority (Exaltation)", day: { a: 19, b: "sun" }, night: { a: 33, b: "moon" } },
];

const norm = (x) => ((x % 360) + 360) % 360;

/**
 * @param {Record<string, number>} lon  longitudes of the bodies, by key
 * @param {number} asc  Ascendant longitude
 * @param {boolean} isDay  true when the Sun is above the horizon
 * @returns {Record<string, number>} lot longitudes by key
 */
export function computeLots(lon, asc, isDay) {
  const out = {};
  const val = (v) => (typeof v === "number" ? v : v in out ? out[v] : lon[v]);
  for (const lot of LOTS) {
    let a, b;
    if (lot.day) {
      ({ a, b } = isDay ? lot.day : lot.night);
    } else {
      [a, b] = !isDay && lot.reverse ? [lot.b, lot.a] : [lot.a, lot.b];
    }
    out[lot.key] = norm(asc + val(a) - val(b));
  }
  return out;
}
