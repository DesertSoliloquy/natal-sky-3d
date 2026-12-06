// Chart calculations, using the Swiss Ephemeris compiled to WebAssembly.
import SwissEPH from "sweph-wasm";
import { BODIES, STARS, DEEP_SKY, ANGLES } from "./points.js";
import { computeLots } from "./lots.js";

export const EPHE_FILES = ["sepl_18.se1", "semo_18.se1", "seas_18.se1", "sefstars.txt"];

const SEFLG_SWIEPH = 2;
const SEFLG_SPEED = 256;

/** Start the engine in the browser, fetching the ephemeris files from `epheUrl`. */
export async function createEngine({ wasmUrl, epheUrl } = {}) {
  const swe = await SwissEPH.init(wasmUrl);
  await swe.swe_set_ephe_path(epheUrl, EPHE_FILES);
  return new Engine(swe);
}

/** Start the engine with files already in memory (used by the Node tests). */
export async function createEngineFromFiles(files, wasmUrl) {
  const swe = await SwissEPH.init(wasmUrl);
  const FS = swe.wasm.FS;
  if (!FS.analyzePath("/ephe").exists) FS.mkdir("/ephe");
  for (const [name, bytes] of Object.entries(files)) FS.writeFile(`/ephe/${name}`, bytes);
  const p = swe.wasm._malloc(16);
  swe.wasm.stringToUTF8("/ephe", p, 16);
  swe.wasm._swe_set_ephe_path(p);
  swe.wasm._free(p);
  return new Engine(swe);
}

const norm = (x) => ((x % 360) + 360) % 360;

export class Engine {
  constructor(swe) {
    this.swe = swe;
  }

  /** Julian day (UT) from a JavaScript Date. */
  julianDay(date) {
    const h = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
    return this.swe.swe_julday(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), h, 1);
  }

  /** Positions of all bodies and stars at a moment. No location needed. */
  positions(jd) {
    const out = {};
    for (const b of BODIES) {
      const r = this.swe.swe_calc_ut(jd, b.se, SEFLG_SWIEPH | SEFLG_SPEED);
      out[b.key] = { lon: r[0], lat: r[1], dist: r[2], speed: r[3], retro: r[3] < 0 };
    }
    for (const s of [...STARS, ...DEEP_SKY]) {
      try {
        const d = this.fixstar(s.se, jd);
        out[s.key] = { lon: d[0], lat: d[1], dist: d[2], speed: 0, retro: false };
      } catch {
        // A star missing from the catalogue is skipped rather than stopping the chart.
      }
    }
    return out;
  }

  /**
   * Position of a fixed star. Calls the C function directly with a full-size name
   * buffer, because the library returns the star's longer full name in that buffer.
   */
  fixstar(name, jd) {
    const w = this.swe.wasm;
    const star = w._malloc(256);
    const xx = w._malloc(6 * 8);
    const err = w._malloc(256);
    try {
      w.stringToUTF8(name, star, 256);
      const rc = w._swe_fixstar2_ut(star, jd, SEFLG_SWIEPH, xx, err);
      if (rc < 0) throw new Error(w.UTF8ToString(err));
      return Array.from({ length: 6 }, (_, i) => w.getValue(xx + i * 8, "double"));
    } finally {
      w._free(star);
      w._free(xx);
      w._free(err);
    }
  }

  /** Houses and angles for a moment and place. hsys is a Swiss Ephemeris code, e.g. "P". */
  houses(jd, lat, lon, hsys) {
    const h = this.swe.swe_houses(jd, lat, lon, hsys);
    const angles = {};
    for (const a of ANGLES) angles[a.key] = h.ascmc[a.index];
    return { cusps: h.cusps.slice(1, 13), angles };
  }

  /** A full natal chart: positions, houses, angles, lots, and the house each point falls in. */
  chart({ date, lat, lon, hsys = "P" }) {
    const jd = this.julianDay(date);
    const pos = this.positions(jd);
    const { cusps, angles } = this.houses(jd, lat, lon, hsys);
    // Day chart when the Sun is in houses 7–12 (above the horizon), measured from the
    // Ascendant so it is the same in every house system.
    const isDay = norm(pos.sun.lon - angles.asc) >= 180;
    const lonByKey = Object.fromEntries(Object.entries(pos).map(([k, v]) => [k, v.lon]));
    const lots = computeLots(lonByKey, angles.asc, isDay);
    const all = { ...pos };
    for (const [k, v] of Object.entries(angles)) all[k] = { lon: v, lat: 0, speed: 0, retro: false };
    for (const [k, v] of Object.entries(lots)) all[k] = { lon: v, lat: 0, speed: 0, retro: false };
    for (const p of Object.values(all)) p.house = houseOf(p.lon, cusps);
    return { jd, date, lat, lon, hsys, isDay, cusps, angles, points: all };
  }
}

/** House number (1–12) of a longitude, given the 12 cusps. */
export function houseOf(lon, cusps) {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i];
    const span = norm(cusps[(i + 1) % 12] - start);
    if (norm(lon - start) < span) return i + 1;
  }
  return 1;
}

/** 146.6 → { sign: 4, deg: 26, min: 36 }. Minutes are truncated, as most chart software does. */
export function splitLon(lon) {
  const l = norm(lon);
  const total = Math.floor(l * 60 + 1e-9);
  return { sign: Math.floor(total / 1800), deg: Math.floor((total % 1800) / 60), min: total % 60 };
}
