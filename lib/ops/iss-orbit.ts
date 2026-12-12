import "server-only";

import { fetchExternal } from "@/lib/ops/fetch-external";
import type { IssLiveTrack, OrbitSegment } from "./iss-orbit-geo";
import { orbitPointsToGlobePath } from "./iss-globe-geo";
import { parseIssElements, type IssElements } from "./iss-elements";
import { sampleIssOrbit, type SatRec, type SatelliteModule } from "./iss-propagation";

export type { IssLiveTrack, OrbitPoint, OrbitSegment } from "./iss-orbit-geo";

const TLE_URL =
  "https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE";

const BACKUP_TLE_URL = "https://api.wheretheiss.at/v1/satellites/25544/tles?format=text";
const TLE_CACHE_MS = 3_600_000;

let tleCache: { elements: IssElements; at: number } | null = null;

export function getIssTleCachedAt(): string | null {
  return tleCache ? new Date(tleCache.at).toISOString() : null;
}

export async function loadIssElements(): Promise<IssElements | null> {
  const now = Date.now();
  if (tleCache && now - tleCache.at < TLE_CACHE_MS && parseIssElements(tleCache.elements, now)) {
    return tleCache.elements;
  }

  for (const url of [TLE_URL, BACKUP_TLE_URL]) {
    try {
      const response = await fetchExternal(url, { next: { revalidate: 3600 } }, url === TLE_URL ? 3000 : 2200);
      if (!response.ok) continue;
      const lines = (await response.text()).split(/\r?\n/).map(line => line.trim());
      const elements = parseIssElements({
        line1: lines.find(line => line.startsWith("1 25544")),
        line2: lines.find(line => line.startsWith("2 25544")),
      }, now);
      if (!elements) continue;
      tleCache = { elements, at: now };
      return elements;
    } catch {
      // Continue with the backup source or the last valid elements.
    }
  }

  return tleCache ? parseIssElements(tleCache.elements, now) : null;
}

export async function loadIssSatrec(): Promise<{
  satrec: SatRec;
  satellite: SatelliteModule;
} | null> {
  const elements = await loadIssElements();
  if (!elements) return null;
  const satellite = await import("satellite.js");
  const satrec = satellite.twoline2satrec(elements.line1, elements.line2);
  return satrec.error ? null : { satrec, satellite };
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

  const isDev = process.env.NODE_ENV === "development";
  const sampled = sampleIssOrbit(
    loaded.satrec, loaded.satellite, Date.now(),
    window.minutesBefore ?? (isDev ? 40 : 52),
    window.minutesAfter ?? (isDev ? 40 : 52),
    window.stepSeconds,
  );
  if (!sampled) return null;
  return {
    ...sampled.track,
    globePast: orbitPointsToGlobePath(sampled.pastPoints),
    globeFuture: orbitPointsToGlobePath(sampled.futurePoints),
  };
}
