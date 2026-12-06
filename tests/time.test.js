import { test } from "node:test";
import assert from "node:assert/strict";
import { zoneFor, toUTC } from "../src/time.js";

test("Kennedy Space Center is in the New York zone", () => {
  assert.equal(zoneFor(28.6084, -80.6043), "America/New_York");
});

test("Los Angeles is in the Los Angeles zone", () => {
  assert.equal(zoneFor(34.05, -118.25), "America/Los_Angeles");
});

test("09:32 on 16 Jul 1969 in Florida was daylight time, 13:32 UTC (the Apollo 11 launch)", () => {
  const r = toUTC({ date: "1969-07-16", time: "09:32", zone: "America/New_York" });
  assert.equal(r.utc.toISOString(), "1969-07-16T13:32:00.000Z");
  assert.equal(r.offsetHours, -4);
});

test("Los Angeles in winter is standard time, UTC −8", () => {
  const r = toUTC({ date: "1975-01-10", time: "12:00", zone: "America/Los_Angeles" });
  assert.equal(r.offsetHours, -8);
});

test("Arizona has no daylight saving in summer", () => {
  const r = toUTC({ date: "1990-07-01", time: "12:00", zone: zoneFor(33.45, -112.07) });
  assert.equal(r.offsetHours, -7);
});

test("a fixed offset overrides the zone", () => {
  const r = toUTC({ date: "1969-07-16", time: "09:32", offsetHours: -5 });
  assert.equal(r.utc.toISOString(), "1969-07-16T14:32:00.000Z");
});
