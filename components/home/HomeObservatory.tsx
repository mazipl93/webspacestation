"use client";

import { useEffect, useRef, useState } from "react";
import { dayInPoland, dayMinutes, localClock, midnight } from "@/lib/astronomy/warsaw-time";
import { OBSERVATION_CITIES, isObservationCity, type ObservationCity } from "@/lib/ops/observation-weather";
import {
  EMPTY_CATALOGUE, cameraPose, createBrowserPlatform, createCatalogueLoader,
  createObservatoryEngine, dragCamera, planetariumAt, zoomCamera,
  type CameraPose, type ObservatoryEngine, type ScreenPoint,
} from "@/lib/planetarium/engine";
import s from "./EveningSky.module.css";

const INITIAL_POSE = cameraPose(180, 25, 65);

export default function HomeObservatory() {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ObservatoryEngine | null>(null);
  const pose = useRef(INITIAL_POSE);
  const dragStart = useRef<{ id: number; x: number; y: number } | null>(null);
  const [city, setCity] = useState<ObservationCity>("Warszawa");
  const [instant, setInstant] = useState(Date.now);
  const [points, setPoints] = useState<ScreenPoint[]>([]);
  const [error, setError] = useState(false);
  const [starsUnavailable, setStarsUnavailable] = useState(false);
  const day = dayInPoland(instant);
  const start = midnight(day);
  const timeLabel = localClock(instant);

  function move(next: CameraPose) {
    pose.current = next;
    engine.current?.setPose(next);
  }

  useEffect(() => {
    const element = host.current;
    if (!element) return;

    const controller = new AbortController();
    const browser = createBrowserPlatform({
      assetBase: process.env.NEXT_PUBLIC_OBSERVATORY_ASSET_BASE,
      device: { mobile: true, saveData: true },
    });
    let visible = true;
    let observer: IntersectionObserver | undefined;
    let scene: ObservatoryEngine;
    try {
      scene = createObservatoryEngine(element, {
        projected: (rows) => setPoints(rows.filter(
          (point) => point.kind === "compass" || (point.kind === "solar" && !point.satellite),
        )),
      }, {
        ...browser,
        isActive: () => visible && browser.isActive(),
        onActiveChange: (callback) => browser.onActiveChange((active) => callback(visible && active)),
      });
    } catch {
      setError(true);
      return;
    }

    engine.current = scene;
    scene.setImageMode(false, false);
    scene.setPose(pose.current);
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        scene.setActive(visible && browser.isActive());
      });
      observer.observe(element);
    }

    createCatalogueLoader(browser).base(controller.signal).then((stars) => {
      if (!controller.signal.aborted) scene.setStars(stars);
    }).catch(() => {
      if (!controller.signal.aborted) setStarsUnavailable(true);
    });

    return () => {
      controller.abort();
      observer?.disconnect();
      scene.dispose();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    if (!engine.current) return;
    const [lat, lon] = OBSERVATION_CITIES[city];
    const location = { lat, lon };
    const date = new Date(instant);
    const sky = planetariumAt(date, location, EMPTY_CATALOGUE);
    engine.current.setSky(date, location, sky.sunAlt, sky.objects, null, sky.sunAz, sky.discs);
  }, [city, instant]);

  if (error) return <p role="status" className={s.loading}>Widok 3D jest niedostępny w tej przeglądarce. Skorzystaj z planera obserwacji.</p>;

  return (
    <div className={s.homeObservatory}>
      <div className={s.homeSkyViewport}>
        <div ref={host} className={s.homeSkyCanvas} tabIndex={0} role="region"
          aria-label="Niebo 3D. Przeciągnij lub użyj strzałek. Plus i minus zmieniają zbliżenie."
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            dragStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          }}
          onPointerMove={(event) => {
            const last = dragStart.current;
            if (!last || last.id !== event.pointerId) return;
            move(dragCamera(pose.current, event.clientX - last.x, event.clientY - last.y, event.currentTarget.clientHeight));
            dragStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
          }}
          onLostPointerCapture={(event) => {
            if (dragStart.current?.id === event.pointerId) dragStart.current = null;
          }}
          onKeyDown={(event) => {
            const { az, alt, fov } = pose.current;
            let next: CameraPose;
            switch (event.key) {
              case "ArrowLeft": next = cameraPose(az - 5, alt, fov); break;
              case "ArrowRight": next = cameraPose(az + 5, alt, fov); break;
              case "ArrowUp": next = cameraPose(az, alt + 5, fov); break;
              case "ArrowDown": next = cameraPose(az, alt - 5, fov); break;
              case "+": next = zoomCamera(pose.current, .8); break;
              case "-": next = zoomCamera(pose.current, 1.25); break;
              default: return;
            }
            event.preventDefault();
            move(next);
          }}
        />
        <div className={s.homeSkyLabels} aria-hidden="true">
          {points.map((point) => <span key={point.id} style={{ left: point.x, top: point.y }}>{point.name}</span>)}
        </div>
      </div>
      <div className={s.homeSkyControls}>
        <label>Miasto
          <select value={city} onChange={(event) => {
            const value = event.target.value;
            if (isObservationCity(value)) setCity(value);
          }}>
            {Object.keys(OBSERVATION_CITIES).map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label>Godzina w Polsce <strong>{timeLabel}</strong>
          <input type="range" min={0} max={dayMinutes(day) - 1} step={1}
            value={Math.floor((instant - start) / 60_000)} aria-valuetext={timeLabel}
            onChange={(event) => setInstant(start + Number(event.target.value) * 60_000)} />
        </label>
        <button type="button" onClick={() => setInstant(Date.now())}>Teraz</button>
        <button type="button" aria-label="Przybliż" onClick={() => move(zoomCamera(pose.current, .8))}>+</button>
        <button type="button" aria-label="Oddal" onClick={() => move(zoomCamera(pose.current, 1.25))}>−</button>
      </div>
      {starsUnavailable && <p role="status">Katalog gwiazd jest chwilowo niedostępny.</p>}
      <p className={s.homeSkyCredits}>
        Tło: <a href="https://svs.gsfc.nasa.gov/4851/" target="_blank" rel="noreferrer">NASA SVS / ESA Gaia</a>,{" "}
        <a href="https://www.eso.org/public/images/eso0932a/" target="_blank" rel="noreferrer">ESO / S. Brunier (CC BY 4.0)</a>.{" "}
        Krajobraz: <a href="https://stellarium.org/landscapes-europe.html" target="_blank" rel="noreferrer">Ľ. Hambálek (CC BY-SA 4.0)</a>.{" "}
        <a href="/planetarium/CREDITS.txt" target="_blank" rel="noreferrer">Katalog HYG i pozostałe źródła</a>
      </p>
    </div>
  );
}
