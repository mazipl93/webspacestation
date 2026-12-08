"use client";

import { useEffect, useRef, useState } from "react";
import { Body, Equator, Observer, SiderealTime } from "astronomy-engine";
import { useLiveIssTrack } from "@/hooks/useLiveIssTrack";
import type { GlobePoint } from "@/lib/ops/iss-globe-geo";
import styles from "./OrbitHome.module.css";

const rad = Math.PI / 180;
const size = 384;
const radius = 182;

function project(lat: number, lon: number, center: number) {
  const phi = lat * rad;
  const delta = (lon - center) * rad;
  return { x: size / 2 + radius * Math.cos(phi) * Math.sin(delta), y: size / 2 - radius * Math.sin(phi), visible: Math.cos(delta) >= 0 };
}

function loadSurface(image: HTMLImageElement) {
  const map = document.createElement("canvas");
  map.width = 1536;
  map.height = 768;
  const ctx = map.getContext("2d")!;
  ctx.drawImage(image, 0, 0, map.width, map.height);
  const texture = ctx.getImageData(0, 0, map.width, map.height).data;
  const samples: { pixel: number; lon: number; row: number; nx: number; ny: number; nz: number }[] = [];
  for (let y = 0; y < size; y++) {
    const ny = (size / 2 - y) / radius;
    if (Math.abs(ny) > 1) continue;
    const row = Math.min(767, Math.floor((0.5 - Math.asin(ny) / Math.PI) * 768)) * 1536;
    for (let x = 0; x < size; x++) {
      const nx = (x - size / 2) / radius;
      const square = 1 - nx * nx - ny * ny;
      if (square < 0) continue;
      const nz = Math.sqrt(square);
      samples.push({pixel: 4 * (y * size + x), lon: (Math.atan2(nx, nz) / (2 * Math.PI) + 0.5) * 1536, row, nx, ny, nz});
    }
  }
  return { texture, samples };
}

export default function OrbitalEarth({ tracker }: { tracker: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useRef<ReturnType<typeof loadSurface> | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [center, setCenter] = useState(20);
  const [route, setRoute] = useState(false);
  const [clock, setClock] = useState(0);
  const drag = useRef<{x: number; center: number} | null>(null);
  const { iss, globePast, globeFuture } = useLiveIssTrack(null);
  useEffect(() => {
    let active = true;
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      try { surface.current = loadSurface(image); setReady(true); } catch { setFailed(true); }
    };
    image.onerror = () => { if (active) setFailed(true); };
    image.src = "/geo/earth-blue-marble.jpg";
    const tick = () => setClock(Date.now());
    tick();
    const timer = setInterval(tick, 60000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  useEffect(() => {
    if (!ready || !clock) return;
    const frame = requestAnimationFrame(() => {
      const ctx = canvas.current?.getContext("2d");
      if (!ctx || !surface.current) return;
      const now = new Date(clock);
      const sun = Equator(Body.Sun, now, new Observer(0, 0, 0), true, true);
      const phi = sun.dec * rad;
      const delta = ((sun.ra - SiderealTime(now)) * 15 - center) * rad;
      const sx = Math.cos(phi) * Math.sin(delta), sy = Math.sin(phi), sz = Math.cos(phi) * Math.cos(delta);
      const { samples, texture } = surface.current;
      const output = ctx.createImageData(size, size);
      const shift = ((center % 360 + 360) % 360) / 360 * 1536;
      for (const point of samples) {
        const pos = (point.row + (Math.floor(point.lon + shift) % 1536)) * 4;
        const light = 0.22 + 0.82 * Math.sqrt(Math.max(0, point.nx * sx + point.ny * sy + point.nz * sz));
        const rim = (1 - point.nz) ** 4;
        const i = point.pixel;
        output.data[i] = texture[pos] * light + 37 * rim;
        output.data[i+1] = texture[pos+1] * light + 106 * rim;
        output.data[i+2] = texture[pos+2] * light + 170 * rim;
        output.data[i+3] = 255;
      }
      ctx.putImageData(output, 0, 0);
      function drawPath(points: GlobePoint[], color: string) {
        if (!ctx) return;
        ctx.beginPath();
        let connected = false;
        for (const point of points) {
          const p = project(point.lat, point.lng, center);
          if (p.visible) { if (connected) ctx.lineTo(p.x,p.y); else ctx.moveTo(p.x,p.y); }
          connected = p.visible;
        }
        ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
      }
      if (route) { drawPath(globePast,"#99c6cc"); drawPath(globeFuture,"#ffd7a3"); }
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, clock, center, route, globePast, globeFuture]);
  const marker = iss && project(iss.latitude, iss.longitude, center);
  function showStation() { if (iss) setCenter(iss.longitude); setRoute(true); }
  return <section className={styles.earth} aria-label="Ziemia i Międzynarodowa Stacja Kosmiczna">
    <div className={styles.earthTitle}><small>Widok z orbity</small><h2>Ziemia</h2></div>
    <div className={styles.planet} onPointerDown={e => { if ((e.target as HTMLElement).closest("button")) return; drag.current = {x:e.clientX,center}; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={e => { if (drag.current) setCenter(drag.current.center + (drag.current.x - e.clientX) * 180 / e.currentTarget.clientWidth); }}
      onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
      <canvas ref={canvas} width={size} height={size} aria-label="Ziemia z oświetloną półkulą i nocnym cieniem" role="img"/>
      {!ready && <span className={styles.loading}>{failed ? "Model Ziemi chwilowo niedostępny" : "Ładowanie Ziemi…"}</span>}
      {ready && marker?.visible && <button className={styles.marker} style={{left:marker.x/size*100+"%",top:marker.y/size*100+"%"}} onClick={()=>setRoute(!route)} aria-pressed={route}>ISS</button>}
    </div>
    <div className={styles.earthFoot}><div className={styles.buttons}><button aria-label="Obróć Ziemię na zachód" onClick={()=>setCenter(center-25)}>←</button><button disabled={!iss} onClick={showStation}>Znajdź ISS</button><button aria-label="Obróć Ziemię na wschód" onClick={()=>setCenter(center+25)}>→</button></div>
    <small>{iss ? "Pozycja ISS · " + new Date(iss.timestamp*1000).toLocaleTimeString("pl-PL",{timeZone:"Europe/Warsaw"}) : "Brak aktualnej pozycji ISS"}</small>
    <small>Granica dnia i nocy · czas rzeczywisty</small>
    {route && <small>{globeFuture.length ? "Jasna linia pokazuje dalszy przelot." : "Trasa chwilowo niedostępna."}</small>}
    <a href={tracker}>Pełny tracker ISS ↗</a></div>
    <small className={styles.credit}>NASA Blue Marble</small>
  </section>;
}
