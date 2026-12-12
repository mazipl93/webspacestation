import { continuousLongitude, finalizeOrbitSegments, unwrapLongitude, type OrbitPoint } from "./iss-orbit-geo";
import type { OpsIssPosition } from "./types";

export type SatRec = import("satellite.js").SatRec;
export type SatelliteModule = typeof import("satellite.js");

export function propagateIss(satrec: SatRec, satellite: SatelliteModule, time: Date): OpsIssPosition | null {
  const state = satellite.propagate(satrec, time);
  if (!state?.position) return null;
  const geo = satellite.eciToGeodetic(state.position, satellite.gstime(time));
  const latitude = satellite.degreesLat(geo.latitude);
  const longitude = unwrapLongitude(satellite.degreesLong(geo.longitude));
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(geo.height)) return null;

  const velocity = state.velocity;
  return {
    latitude,
    longitude,
    timestamp: Math.floor(time.getTime() / 1000),
    altitudeKm: Math.round(geo.height * 10) / 10,
    ...(velocity ? { velocityKmh: Math.round(Math.hypot(velocity.x, velocity.y, velocity.z) * 3600) } : {}),
  };
}

export function sampleIssOrbit(
  satrec: SatRec,
  satellite: SatelliteModule,
  now: number,
  minutesBefore = 52,
  minutesAfter = 52,
  stepSeconds = 45,
) {
  if (!Number.isFinite(stepSeconds) || stepSeconds <= 0) return null;
  const iss = propagateIss(satrec, satellite, new Date(now));
  if (!iss) return null;
  const pastPoints: OrbitPoint[] = [];
  const futurePoints: OrbitPoint[] = [];
  let previousLon: number | null = null;
  const sample = (position: OpsIssPosition): OrbitPoint => {
    const lon = continuousLongitude(position.longitude, previousLon);
    previousLon = lon;
    return { lat: position.latitude, lon, altKm: position.altitudeKm };
  };
  const step = stepSeconds * 1000;
  const start = now - minutesBefore * 60_000;
  const end = now + minutesAfter * 60_000;
  for (let t = start; t < now; t += step) {
    const position = propagateIss(satrec, satellite, new Date(t));
    if (position) pastPoints.push(sample(position));
  }

  const current = sample(iss);
  pastPoints.push(current);
  futurePoints.push(current);
  for (let t = now + step; t <= end; t += step) {
    const position = propagateIss(satrec, satellite, new Date(t));
    if (position) futurePoints.push(sample(position));
  }

  return {
    track: {
      iss,
      orbitPast: finalizeOrbitSegments(pastPoints, iss.longitude),
      orbitFuture: finalizeOrbitSegments(futurePoints, iss.longitude),
    },
    pastPoints,
    futurePoints,
  };
}
