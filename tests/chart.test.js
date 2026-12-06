// Checks the engine on the Apollo 11 launch: 16 Jul 1969, 09:32 EDT (13:32 UTC),
// Kennedy Space Center, Florida, Placidus houses. The engine was first checked
// against independent chart software to the arcminute; these values guard against
// any later change that moves a result.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { createEngineFromFiles, splitLon, EPHE_FILES } from "../src/engine.js";
import { SIGNS } from "../src/points.js";

const require = createRequire(import.meta.url);
const wasmPath = require.resolve("sweph-wasm").replace(/index\.c?js$/, "wasm/swisseph.wasm");

// Node's fetch cannot read file: URLs, which the WebAssembly loader uses.
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) =>
  String(u).startsWith("file:")
    ? new Response(fs.readFileSync(new URL(String(u))), { headers: { "content-type": "application/wasm" } })
    : realFetch(u, o);

const files = Object.fromEntries(EPHE_FILES.map((f) => [f, fs.readFileSync(new URL(`../public/ephe/${f}`, import.meta.url))]));
const engine = await createEngineFromFiles(files, "file://" + wasmPath);
const chart = engine.chart({
  date: new Date("1969-07-16T13:32:00Z"),
  lat: 28.6084,
  lon: -80.6043,
  hsys: "P",
});

const fmt = (lon) => {
  const { sign, deg, min } = splitLon(lon);
  return `${deg}°${String(min).padStart(2, "0")}' ${SIGNS[sign].name}`;
};

const expected = {
  sun: ["23°49' Cancer", 11], moon: ["15°24' Leo", 12], mercury: ["16°43' Cancer", 11],
  venus: ["10°20' Gemini", 10], mars: ["2°10' Sagittarius", 4], jupiter: ["0°08' Libra", 2],
  saturn: ["7°51' Taurus", 9], uranus: ["0°32' Libra", 2], neptune: ["26°04' Scorpio", 3],
  pluto: ["22°54' Virgo", 1], node: ["24°12' Pisces", 7], lilith: ["13°57' Cancer", 11],
  chiron: ["6°51' Aries", 8], fortune: ["22°20' Virgo", 1], spirit: ["9°10' Leo", 12],
  vertex: ["3°47' Capricorn", 5], asc: ["0°45' Virgo", 1], mc: ["28°50' Taurus", 10],
};

for (const [key, [pos, house]] of Object.entries(expected)) {
  test(`${key} is ${pos} in house ${house}`, () => {
    const p = chart.points[key];
    // Allow one arcminute for rounding differences.
    const want = SIGNS.findIndex((s) => pos.endsWith(s.name)) * 30 + parseInt(pos) + parseInt(pos.split("°")[1]) / 60;
    const diff = Math.abs(((p.lon - want + 540) % 360) - 180);
    assert.ok(diff < 1.5 / 60, `got ${fmt(p.lon)}`);
    assert.equal(p.house, house);
  });
}

test("Neptune, Chiron and the Node are retrograde; the Sun is not", () => {
  assert.ok(chart.points.neptune.retro && chart.points.chiron.retro && chart.points.node.retro);
  assert.ok(!chart.points.sun.retro);
});

test("all fixed stars and deep-sky points are found", () => {
  for (const k of ["regulus", "algol", "toliman", "asellus", "galcenter", "greatattractor", "supergalcenter", "polaris", "deneb"]) {
    assert.ok(chart.points[k], `missing ${k}`);
  }
});

test("every house system gives 12 cusps", () => {
  for (const h of ["P", "W", "O", "K", "R"]) {
    const c = engine.chart({ date: chart.date, lat: chart.lat, lon: chart.lon, hsys: h }).cusps;
    assert.equal(c.length, 12);
    assert.ok(c.every((x) => Number.isFinite(x)));
  }
});
