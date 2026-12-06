// The time spiral: where the bodies will be over a span of time, and when they
// make exact aspects to natal points.

export const SPANS = [
  { days: 30, label: "1 month" },
  { days: 90, label: "3 months" },
  { days: 365, label: "1 year" },
  { days: 365 * 3, label: "3 years" },
  { days: 365 * 12, label: "12 years" },
];

/**
 * Sample positions from `start` over `days`.
 * @param {(date: Date) => Record<string, {lon: number}>} positionsAt
 * @returns {{start: Date, days: number, samples: Array<{t: number, date: Date, pos: Record<string, number>}>}}
 *   t runs from 0 (start) to 1 (end); pos holds longitudes by key.
 */
export function sampleSpan(positionsAt, start, days, keys, count = 720) {
  const samples = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const date = new Date(start.getTime() + t * days * 86400000);
    const all = positionsAt(date);
    const pos = {};
    for (const k of keys) if (all[k]) pos[k] = all[k].lon;
    samples.push({ t, date, pos });
  }
  return { start, days, samples };
}

/** Signed difference a − b, in (−180, 180]. */
export function signedDiff(a, b) {
  let d = (((a - b) % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

/**
 * Moments when a moving body is exactly at an aspect angle to a natal point.
 * @param {ReturnType<typeof sampleSpan>} span
 * @param {Array<{key: string, lon: number}>} natal
 * @param {Array<{key: string, angle: number}>} aspects  e.g. conjunction 0, square 90
 * @returns {Array<{body: string, natal: string, aspect: object, t: number, date: Date, lon: number}>}
 */
export function findCrossings(span, natal, aspects) {
  const out = [];
  const { samples, start, days } = span;
  const bodies = Object.keys(samples[0].pos);
  for (const body of bodies) {
    for (const n of natal) {
      for (const asp of aspects) {
        // An aspect angle of 90 can be made on either side, so try +angle and −angle.
        const targets = asp.angle === 0 || asp.angle === 180 ? [asp.angle] : [asp.angle, -asp.angle];
        for (const target of targets) {
          let prev = signedDiff(samples[0].pos[body], n.lon + target);
          for (let i = 1; i < samples.length; i++) {
            const cur = signedDiff(samples[i].pos[body], n.lon + target);
            // A real crossing changes sign near zero, not across the ±180 seam.
            if (prev !== 0 && Math.sign(cur) !== Math.sign(prev) && Math.abs(cur - prev) < 90) {
              const f = prev / (prev - cur);
              const t = samples[i - 1].t + f * (samples[i].t - samples[i - 1].t);
              out.push({
                body, natal: n.key, aspect: asp, t,
                date: new Date(start.getTime() + t * days * 86400000),
                lon: n.lon + target,
              });
            }
            prev = cur;
          }
        }
      }
    }
  }
  return out.sort((a, b) => a.t - b.t);
}
