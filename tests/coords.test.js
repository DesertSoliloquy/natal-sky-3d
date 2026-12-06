import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCoord } from "../src/coords.js";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-4, `${a} vs ${b}`);

test("decimal", () => {
  near(parseCoord("28.6084", "lat"), 28.6084);
  near(parseCoord("-80.6043", "lon"), -80.6043);
});
test("compact astrological form", () => {
  near(parseCoord("28N36", "lat"), 28 + 36 / 60);
  near(parseCoord("80W36", "lon"), -(80 + 36 / 60));
  near(parseCoord("33s52", "lat"), -(33 + 52 / 60));
});
test("degrees and minutes with symbols", () => {
  near(parseCoord("28°36'N", "lat"), 28 + 36 / 60);
  near(parseCoord("80° 36' W", "lon"), -(80 + 36 / 60));
  near(parseCoord("28 36 30 N", "lat"), 28 + 36 / 60 + 30 / 3600);
});
test("rejects nonsense and wrong hemisphere", () => {
  assert.equal(parseCoord("abc", "lat"), null);
  assert.equal(parseCoord("95", "lat"), null);
  assert.equal(parseCoord("28E36", "lat"), null);
});
