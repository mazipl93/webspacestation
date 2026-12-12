"use client";

import { useEffect, useState } from "react";
import {
  ISS_ELEMENTS_PATH, ISS_ELEMENTS_REFRESH_MS, issElementsAreAging, issElementsEpoch,
  parseIssElements, type IssElements,
} from "@/lib/ops/iss-elements";
import { propagateIss, sampleIssOrbit } from "@/lib/ops/iss-propagation";
import type { IssTrack2D } from "@/lib/ops/iss-orbit-geo";
import type { OpsIssPosition } from "@/lib/ops/types";

const SESSION_KEY = "wss-iss-elements-v1";
const RETRY_MS = 60_000;
const ORBIT_REFRESH_MS = 25_000;

function readStoredElements() {
  try {
    return parseIssElements(JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null"));
  } catch {
    return null;
  }
}

function storeElements(elements: IssElements) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(elements));
  } catch {
    // The tracker can run without browser storage.
  }
}

export function useIssLiveOrbit() {
  const [elements, setElements] = useState<IssElements | null>(null);
  const [track, setTrack] = useState<IssTrack2D | null>(null);
  const [iss, setIss] = useState<OpsIssPosition | null>(null);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);

  useEffect(() => {
    const saved = readStoredElements();
    if (saved) setElements(saved);
    const lifetime = new AbortController();
    let nextRefreshAt = 0;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout>;
    let newestEpoch = saved ? issElementsEpoch(saved) : -Infinity;

    async function refresh() {
      if (lifetime.signal.aborted || document.hidden || inFlight) return;
      clearTimeout(timer);
      const remaining = nextRefreshAt - Date.now();
      if (remaining > 0) {
        timer = setTimeout(refresh, remaining);
        return;
      }
      inFlight = true;
      let interval = ISS_ELEMENTS_REFRESH_MS;
      const request = new AbortController();
      const abortRequest = () => request.abort();
      const timeout = setTimeout(abortRequest, 10_000);
      lifetime.signal.addEventListener("abort", abortRequest, { once: true });
      try {
        const response = await fetch(ISS_ELEMENTS_PATH, { signal: request.signal });
        if (!response.ok) throw new Error("Missing ISS elements");
        const incoming = parseIssElements(await response.json());
        if (!incoming) throw new Error("Invalid ISS elements");
        if (lifetime.signal.aborted) return;
        const epoch = issElementsEpoch(incoming);
        if (epoch >= newestEpoch) {
          newestEpoch = epoch;
          setElements(current => current?.line1 === incoming.line1 && current.line2 === incoming.line2 ? current : incoming);
          storeElements(incoming);
        }
        setFetchFailed(false);
      } catch {
        if (!lifetime.signal.aborted) setFetchFailed(true);
        interval = RETRY_MS;
      } finally {
        clearTimeout(timeout);
        lifetime.signal.removeEventListener("abort", abortRequest);
        inFlight = false;
        nextRefreshAt = Date.now() + interval;
        if (!lifetime.signal.aborted && !document.hidden) timer = setTimeout(refresh, interval);
      }
    }

    function onVisibilityChange() {
      if (document.hidden) clearTimeout(timer);
      else void refresh();
    }
    void refresh();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      lifetime.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!elements) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let onVisibilityChange: (() => void) | undefined;

    void import("satellite.js").then(satellite => {
      if (!active) return;
      const satrec = satellite.twoline2satrec(elements.line1, elements.line2);
      if (satrec.error) throw new Error("Invalid ISS orbit");
      let lastOrbitAt = 0;
      const update = () => {
        if (document.hidden || !active) return;
        const now = Date.now();
        const position = parseIssElements(elements, now) && propagateIss(satrec, satellite, new Date(now));
        if (position) {
          setIss(position);
          if (now - lastOrbitAt >= ORBIT_REFRESH_MS) {
            setTrack(sampleIssOrbit(satrec, satellite, now)?.track ?? null);
            lastOrbitAt = now;
          }
        } else {
          setIss(null);
          setTrack(null);
        }
        setModelFailed(!position);
        timer = setTimeout(update, 1000 - now % 1000);
      };

      onVisibilityChange = () => {
        clearTimeout(timer);
        if (!document.hidden) {
          lastOrbitAt = 0;
          update();
        }
      };
      document.addEventListener("visibilitychange", onVisibilityChange);
      update();
    }).catch(() => {
      if (active) {
        setModelFailed(true);
        setIss(null);
        setTrack(null);
      }
    });

    return () => {
      active = false;
      clearTimeout(timer);
      if (onVisibilityChange) document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [elements]);

  return { track, iss, failed: fetchFailed || modelFailed, aging: elements ? issElementsAreAging(elements) : false };
}
