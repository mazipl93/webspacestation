import test from "node:test";
import assert from "node:assert/strict";
import * as satellite from "satellite.js";
import { issElementsAreAging, issElementsEpoch, parseIssElements } from "./iss-elements";
import { propagateIss, sampleIssOrbit } from "./iss-propagation";

const example = {
  line1: "1 25544U 98067A   26345.90453227  .00007782  00000+0  14493-3 0  9999",
  line2: "2 25544  51.6308 140.5419 0007170 119.4032 240.7674 15.49842334599303",
};
const now = Date.parse("2026-12-12T08:30:00Z");
const day = 86_400_000;

test("accepts only current orbital elements for ISS and marks aging data", () => {
  assert.deepEqual(parseIssElements(example, now), example);
  assert.equal(issElementsAreAging(example, now), false);
  assert.equal(issElementsAreAging(example, now + 3 * day), true);
  assert.equal(parseIssElements(example, now + 8 * day), null);
  assert.equal(parseIssElements(example, now - 2 * day), null);
  assert.equal(parseIssElements({ ...example, line2: example.line2.replace("25544", "25545") }, now), null);
  assert.equal(issElementsEpoch(example), Date.UTC(2026, 0, 1) + (345.90453227 - 1) * day);
});

test("updates position every second and keeps the track attached to the station", () => {
  const satrec = satellite.twoline2satrec(example.line1, example.line2);
  const orbit = sampleIssOrbit(satrec, satellite, now);
  const next = propagateIss(satrec, satellite, new Date(now + 1000));
  assert.ok(orbit && next);
  const { iss, orbitPast, orbitFuture } = orbit.track;
  assert.equal(next.timestamp - iss.timestamp, 1);
  assert.notEqual(next.longitude, iss.longitude);
  assert.ok(Math.abs(next.longitude - iss.longitude) < 1);
  assert.ok(next.altitudeKm && next.altitudeKm > 350 && next.altitudeKm < 500);
  assert.equal(orbitPast.at(-1)?.at(-1)?.lat, iss.latitude);
  assert.equal(orbitFuture[0]?.[0].lat, iss.latitude);
  for (const segment of [...orbitPast, ...orbitFuture]) {
    assert.ok(segment.every((point, index) => index === 0 || Math.abs(point.lon - segment[index - 1].lon) <= 180));
  }
  assert.equal(sampleIssOrbit(satrec, satellite, now, 52, 52, 0), null);
});
