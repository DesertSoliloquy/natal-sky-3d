import { test } from "node:test";
import assert from "node:assert/strict";
import { sampleSpan, findCrossings, signedDiff } from "../src/spiral.js";

// A pretend body moving 1° a day from 0° Aries.
const start = new Date("2026-01-01T00:00:00Z");
const fake = (d) => ({ x: { lon: ((d - start) / 86400000) % 360 } });

test("signedDiff wraps", () => {
  assert.equal(signedDiff(5, 355), 10);
  assert.equal(signedDiff(355, 5), -10);
});

test("a body moving 1°/day conjoins a natal point at 100° on day 100", () => {
  const span = sampleSpan(fake, start, 200, ["x"], 400);
  const c = findCrossings(span, [{ key: "sun", lon: 100 }], [{ key: "conjunction", angle: 0 }]);
  assert.equal(c.length, 1);
  assert.ok(Math.abs((c[0].date - start) / 86400000 - 100) < 0.01);
});

test("squares are found on both sides", () => {
  const span = sampleSpan(fake, start, 359, ["x"], 720);
  const c = findCrossings(span, [{ key: "sun", lon: 180 }], [{ key: "square", angle: 90 }]);
  const days = c.map((x) => Math.round((x.date - start) / 86400000)).sort((a, b) => a - b);
  assert.deepEqual(days, [90, 270]);
});
