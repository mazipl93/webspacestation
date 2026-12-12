import "server-only";

import { fetchExternal } from "@/lib/ops/fetch-external";
import {
  continuousLongitude,
  finalizeOrbitSegments,
  unwrapLongitude,
  type IssLiveTrack,
  type OrbitPoint,
  type OrbitSegment,
} from "@/lib/ops/iss-orbit-geo";
import {
  orbitPointsToGlobePath,
  type GlobePoint,
} from "@/lib/ops/iss-globe-geo";
import type { OpsIssPosition } from "@/lib/ops/types";

export type { IssLiveTrack, OrbitPoint, OrbitSegment } from "@/lib/ops/iss-orbit-geo";

const TLE_URL =
  "https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE";

const BACKUP_TLE_URL = "https://api.wheretheiss.at/v1/satellites/25544/tles?format=text";
const TLE_CACHE_MS = 3_600_000;
const MAX_TLE_AGE_DAYS = 7;

function hasRecentEpoch(satrec: SatRec, now: number) {
  const currentJulianDay = now / 86_400_000 + 2_440_587.5;
  return Number.isFinite(satrec.jdsatepoch) && Math.abs(currentJulianDay - satrec.jdsatepoch) <= MAX_TLE_AGE_DAYS;
}

type SatRec = import("satellite.js").SatRec;
type SatelliteModule = typeof import("satellite.js");

let tleCache: { satrec: SatRec; satellite: SatelliteModule; at: number } | null =
  null;

/** ISO timestamp ostatniego pobrania TLE (wspólne dla mapy, orbity i przelotów). */
export function getIssTleCachedAt(): string | null {
  return tleCache ? new Date(tleCache.at).toISOString() : null;
}

export async function loadIssSatrec(): Promise<{
  satrec: SatRec;
  satellite: SatelliteModule;
} | null> {
  const now = Date.now();
  if (tleCache && now - tleCache.at < TLE_CACHE_MS && hasRecentEpoch(tleCache.satrec, now)) {
    return tleCache;
  }

  for (const url of [TLE_URL, BACKUP_TLE_URL]) {
    try {
      const response = await fetchExternal(url, { next: { revalidate: 3600 } }, 3500);
      if (!response.ok) continue;
      const lines = (await response.text()).split(/\r?\n/).map(line => line.trim());
      const first = lines.find(line => line.startsWith("1 25544"));
      const second = lines.find(line => line.startsWith("2 25544"));
      if (!first || !second || first.length < 69 || second.length < 69) continue;
      const satellite = await import("satellite.js");
      const satrec = satellite.twoline2satrec(first, second);
      if (satrec.error || !hasRecentEpoch(satrec, now)) continue;
      tleCache = { satrec, satellite, at: now };
      return tleCache;
    } catch {
      // The backup feed is tried before falling back to the last usable orbit.
    }
  }
  return tleCache && hasRecentEpoch(tleCache.satrec, now) ? tleCache : null;
}

function propagatePoint(
  satrec: SatRec,
  satellite: SatelliteModule,
  time: Date,
  prevLon: number | null,
): OrbitPoint | null {
  const pv = satellite.propagate(satrec, time);
  if (!pv || !pv.position || typeof pv.position === "boolean") return null;

  const gmst = satellite.gstime(time);
  const geo = satellite.eciToGeodetic(pv.position, gmst);
  const rawLon = satellite.degreesLong(geo.longitude);
  return {
    lat: satellite.degreesLat(geo.latitude),
    lon: continuousLongitude(rawLon, prevLon),
    altKm:
      typeof geo.height === "number"
        ? Math.round(geo.height * 10) / 10
        : undefined,
  };
}

function propagateIss(
  satrec: SatRec,
  satellite: SatelliteModule,
  time: Date,
): OpsIssPosition | null {
  const pv = satellite.propagate(satrec, time);
  if (!pv || !pv.position || typeof pv.position === "boolean") return null;

  const gmst = satellite.gstime(time);
  const geo = satellite.eciToGeodetic(pv.position, gmst);

  let velocityKmh: number | undefined;
  if (pv.velocity && typeof pv.velocity !== "boolean") {
    const { x, y, z } = pv.velocity;
    velocityKmh = Math.round(Math.hypot(x, y, z) * 3600);
  }

  return {
    latitude: satellite.degreesLat(geo.latitude),
    longitude: unwrapLongitude(satellite.degreesLong(geo.longitude)),
    timestamp: Math.floor(time.getTime() / 1000),
    altitudeKm:
      typeof geo.height === "number"
        ? Math.round(geo.height * 10) / 10
        : undefined,
    velocityKmh,
  };
}

type OrbitWindow = {
  minutesBefore?: number;
  minutesAfter?: number;
  stepSeconds?: number;
};

/** Ground track ISS z TLE Celestrak + SGP4 (tylko serwer). */
export async function computeIssOrbitSegments(
  minutesBefore = 52,
  minutesAfter = 52,
  stepSeconds = 45,
): Promise<OrbitSegment[]> {
  const track = await computeIssLiveTrack({
    minutesBefore,
    minutesAfter,
    stepSeconds,
  });
  if (!track) return [];
  return [...track.orbitPast, ...track.orbitFuture];
}

/** Pozycja + ground track z tego samego propagatora (marker leży na linii). */
export async function computeIssLiveTrack(
  window: OrbitWindow = {},
): Promise<IssLiveTrack | null> {
  const loaded = await loadIssSatrec();
  if (!loaded) return null;

  const { satrec, satellite } = loaded;
  const isDev = process.env.NODE_ENV === "development";
  const minutesBefore = window.minutesBefore ?? (isDev ? 40 : 52);
  const minutesAfter = window.minutesAfter ?? (isDev ? 40 : 52);
  const stepSeconds = window.stepSeconds ?? 45;
  const stepMs = stepSeconds * 1000;
  const now = Date.now();
  const nowDate = new Date(now);

  const iss = propagateIss(satrec, satellite, nowDate);
  if (!iss) return null;

  const start = now - minutesBefore * 60_000;
  const end = now + minutesAfter * 60_000;
  const allPoints: { point: OrbitPoint; t: number }[] = [];
  let prevLon: number | null = null;

  for (let t = start; t <= end; t += stepMs) {
    const p = propagatePoint(satrec, satellite, new Date(t), prevLon);
    if (!p) continue;
    allPoints.push({ point: p, t });
    prevLon = p.lon;
  }

  if (allPoints.length < 2) return null;

  let nowIdx = 0;
  let bestDt = Infinity;
  for (let i = 0; i < allPoints.length; i++) {
    const dt = Math.abs(allPoints[i]!.t - now);
    if (dt < bestDt) {
      bestDt = dt;
      nowIdx = i;
    }
  }

  const prevLonBeforeNow =
    nowIdx > 0 ? allPoints[nowIdx - 1]!.point.lon : null;
  const issPoint: OrbitPoint = {
    lat: iss.latitude,
    lon: continuousLongitude(iss.longitude, prevLonBeforeNow),
    altKm: iss.altitudeKm,
  };

  const pastPoints = [
    ...allPoints.slice(0, nowIdx).map((x) => x.point),
    issPoint,
  ];
  const futurePoints = [
    issPoint,
    ...allPoints.slice(nowIdx + 1).map((x) => x.point),
  ];

  const globePast: GlobePoint[] = orbitPointsToGlobePath(pastPoints);
  const globeFuture: GlobePoint[] = orbitPointsToGlobePath(futurePoints);

  return {
    iss,
    orbitPast: finalizeOrbitSegments(pastPoints, iss.longitude),
    orbitFuture: finalizeOrbitSegments(futurePoints, iss.longitude),
    globePast,
    globeFuture,
  };
}
