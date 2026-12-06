import { test } from "node:test";
import assert from "node:assert/strict";
import { findAspects, separation, ASPECTS } from "../src/aspects.js";

const all = new Set(ASPECTS.map((a) => a.key));

test("separation wraps around 0° Aries", () => {
  assert.equal(separation(355, 5), 10);
  assert.equal(separation(10, 190), 180);
});

test("Sun 26°36' Leo trines Jupiter 23°46' Sag within 6°", () => {
  const pts = [{ key: "sun", lon: 146.6 }, { key: "jupiter", lon: 263.77 }];
  const r = findAspects(pts, pts, 6, all);
  assert.equal(r.length, 1);
  assert.equal(r[0].aspect.key, "trine");
});

test("a smaller orb removes the aspect", () => {
  const pts = [{ key: "sun", lon: 146.6 }, { key: "jupiter", lon: 263.77 }];
  assert.equal(findAspects(pts, pts, 2, all).length, 0);
});

test("switched-off aspects are not found", () => {
  const pts = [{ key: "a", lon: 0 }, { key: "b", lon: 90 }];
  assert.equal(findAspects(pts, pts, 6, new Set(["trine"])).length, 0);
});

test("two lists compare every pair", () => {
  const natal = [{ key: "sun", lon: 10 }];
  const now = [{ key: "sun", lon: 190 }, { key: "moon", lon: 12 }];
  const r = findAspects(natal, now, 6, all);
  assert.deepEqual(r.map((x) => x.aspect.key).sort(), ["conjunction", "opposition"]);
});

test("a faster body behind a slower one is applying", () => {
  // Moon at 10° moving 13°/day, Saturn at 15° moving slowly: conjunction applying.
  const pts = [{ key: "saturn", lon: 15, speed: 0.03 }, { key: "moon", lon: 10, speed: 13 }];
  const [x] = findAspects(pts, pts, 8, all);
  assert.equal(x.aspect.key, "conjunction");
  assert.equal(x.applying, true);
  assert.equal(x.a, "moon", "the faster body is listed first");
});

test("the same pair after exactness is separating", () => {
  const pts = [{ key: "moon", lon: 20, speed: 13 }, { key: "saturn", lon: 15, speed: 0.03 }];
  assert.equal(findAspects(pts, pts, 8, all)[0].applying, false);
});

test("retrograde motion back toward the exact angle counts as applying", () => {
  // Mercury retrograde at 20° moving back toward Jupiter at 15°.
  const pts = [{ key: "mercury", lon: 20, speed: -0.8 }, { key: "jupiter", lon: 15, speed: 0.1 }];
  assert.equal(findAspects(pts, pts, 8, all)[0].applying, true);
});

test("sky to natal: a body moving toward a fixed natal point is applying", () => {
  const sky = [{ key: "jupiter", lon: 144, speed: 0.1 }];
  const natal = [{ key: "sun", lon: 146.6 }];
  const [x] = findAspects(sky, natal, 3, all);
  assert.equal(x.applying, true);
  assert.equal(x.a, "jupiter");
});
