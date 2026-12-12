"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { IssTrack2D } from "@/lib/ops/iss-orbit-geo";
import type { OpsIssPosition, OpsMapPin } from "@/lib/ops/types";
import css from "./IssDesk.module.css";

type Observer = { lat: number; lon: number; name: string };
const worldBounds = L.latLngBounds([-85.0511, -180], [85.0511, 180]);
const worldZoom = (width: number) => Math.max(0, Math.log2(width / 256));

export default function IssMap2D({ track, position, observer }: {
  track: IssTrack2D | null;
  position: OpsIssPosition | null;
  observer: Observer;
}) {
  const host = useRef<HTMLDivElement>(null);
  const fullscreenButton = useRef<HTMLButtonElement>(null);
  const map = useRef<L.Map | null>(null);
  const orbit = useRef<L.LayerGroup | null>(null);
  const sites = useRef<L.LayerGroup | null>(null);
  const station = useRef<L.Marker | null>(null);
  const range = useRef<L.Circle | null>(null);
  const observerMarker = useRef<L.CircleMarker | null>(null);
  const following = useRef(true);
  const [ready, setReady] = useState(false);
  const [follow, setFollow] = useState(true);
  const [showSites, setShowSites] = useState(false);
  const [showRange, setShowRange] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [pins, setPins] = useState<OpsMapPin[] | null>(null);
  const [siteError, setSiteError] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const minZoom = worldZoom(element.clientWidth);
    const instance = L.map(element, {
      center: [0, 0],
      zoom: minZoom,
      minZoom,
      maxZoom: 8,
      maxBounds: worldBounds,
      maxBoundsViscosity: 1,
      zoomSnap: 0,
      scrollWheelZoom: false,
    });
    map.current = instance;
    L.imageOverlay("/geo/iss-world-preview.webp", worldBounds, {
      pane: "tilePane",
      zIndex: 1,
      attribution: "Mapa poglądowa: NASA Blue Marble",
      alt: "",
    }).addTo(instance);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Tiles © Esri, Earthstar Geographics, Maxar and GIS community",
      maxZoom: 8,
      zIndex: 2,
      noWrap: true,
      updateWhenIdle: true,
    }).addTo(instance);
    orbit.current = L.layerGroup().addTo(instance);
    sites.current = L.layerGroup().addTo(instance);
    instance.on("dragstart", () => {
      following.current = false;
      setFollow(false);
    });

    const sizeObserver = new ResizeObserver(() => {
      const wasGlobalView = instance.getZoom() === instance.getMinZoom();
      instance.invalidateSize({ pan: false });
      instance.setMinZoom(worldZoom(element.clientWidth));
      if (wasGlobalView) instance.setZoom(instance.getMinZoom(), { animate: false });
      instance.panInsideBounds(worldBounds, { animate: false });
    });
    sizeObserver.observe(element);
    setReady(true);
    return () => {
      sizeObserver.disconnect();
      instance.remove();
      map.current = null;
      orbit.current = null;
      sites.current = null;
      station.current = null;
      range.current = null;
      observerMarker.current = null;
    };
  }, []);

  useEffect(() => {
    if (!showSites || pins) return;
    const controller = new AbortController();
    setSiteError(false);
    fetch("/api/ops/iss-launch-sites", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Missing launch sites");
        return response.json() as Promise<OpsMapPin[]>;
      })
      .then(data => { if (!controller.signal.aborted) setPins(data); })
      .catch(() => { if (!controller.signal.aborted) setSiteError(true); });
    return () => controller.abort();
  }, [showSites, pins]);

  useEffect(() => {
    if (!ready || !sites.current) return;
    const layer = sites.current;
    layer.clearLayers();
    if (!showSites) return;
    for (const pin of pins ?? []) {
      if (!Number.isFinite(pin.lat) || !Number.isFinite(pin.lon)) continue;
      const label = document.createElement("span");
      label.textContent = `${pin.label} · ${pin.sublabel}`;
      L.circleMarker([pin.lat, pin.lon], { radius: 5, color: "#e1bd84", fillOpacity: 0.8, weight: 1 })
        .bindTooltip(label).addTo(layer);
    }
  }, [ready, showSites, pins]);

  useEffect(() => {
    if (!ready || !orbit.current || !map.current) return;
    const layer = orbit.current;
    const instance = map.current;
    layer.clearLayers();
    for (const [segments, color, dash] of [
      [track?.orbitPast ?? [], "#a7e8f4", undefined],
      [track?.orbitFuture ?? [], "#ffd28c", "7 8"],
    ] as const) {
      for (const segment of segments) {
        if (segment.length < 2) continue;
        const path = segment.map(p => L.latLng(p.lat, p.lon));
        L.polyline(path, { color: "#0b1722", opacity: 0.8, weight: 6, dashArray: dash, interactive: false }).addTo(layer);
        L.polyline(path, { color, weight: 3, dashArray: dash, interactive: false }).addTo(layer);
        if (!dash || path.length < 8) continue;

        const index = Math.floor(path.length / 2);
        const point = instance.project(path[index]);
        const ahead = instance.project(path[index + 1]);
        const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
        const arrow = document.createElement("span");
        arrow.className = css.orbitArrow;
        arrow.style.rotate = `${angle}deg`;
        L.marker(path[index], {
          icon: L.divIcon({ className: css.orbitArrowIcon, html: arrow, iconSize: [20, 20], iconAnchor: [10, 10] }),
          interactive: false,
          keyboard: false,
        }).addTo(layer);
      }
    }
  }, [ready, track]);

  useEffect(() => {
    if (!ready || !map.current) return;
    if (!observerMarker.current) {
      observerMarker.current = L.circleMarker([observer.lat, observer.lon], {
        radius: 6, color: "#fff", fillColor: "#84c8e1", fillOpacity: 1, weight: 2,
      }).addTo(map.current);
      observerMarker.current.bindTooltip("Miejsce obserwacji");
    }
    observerMarker.current.setLatLng([observer.lat, observer.lon]);
  }, [ready, observer]);

  useEffect(() => {
    if (!ready || !map.current) return;
    const instance = map.current;
    if (!position) {
      station.current?.remove();
      range.current?.remove();
      station.current = null;
      range.current = null;
      return;
    }

    const target = L.latLng(position.latitude, position.longitude);
    if (!station.current) {
      const glyph = document.createElement("span");
      glyph.className = css.stationGlyph;
      const image = document.createElement("img");
      image.src = "/images/ops-pads/iss-silhouette.svg";
      image.alt = "";
      const label = document.createElement("span");
      label.textContent = "ISS";
      glyph.append(image, label);
      station.current = L.marker(target, {
        icon: L.divIcon({ className: css.stationIcon, html: glyph, iconSize: [55, 55], iconAnchor: [27, 38] }),
        title: "Międzynarodowa Stacja Kosmiczna",
        alt: "Międzynarodowa Stacja Kosmiczna",
        zIndexOffset: 500,
      }).bindPopup("Międzynarodowa Stacja Kosmiczna").addTo(instance);
      if (following.current && instance.getZoom() > instance.getMinZoom()) instance.panTo(target, { animate: false });
    }

    const marker = station.current;
    const glyph = marker.getElement()?.firstElementChild as HTMLElement | null;
    const start = marker.getLatLng();
    const moveMarker = (latLng: L.LatLng) => {
      marker.setLatLng(latLng);
      if (glyph) {
        const projected = instance.project(latLng);
        const dx = projected.x - Math.round(projected.x);
        const dy = projected.y - Math.round(projected.y);
        glyph.style.translate = `${dx}px ${dy}px`;
      }
    };
    let frame = 0;
    const motionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (motionReduced || Math.abs(target.lng - start.lng) > 180 || start.equals(target)) {
      moveMarker(target);
    } else {
      const started = performance.now();
      const move = (time: number) => {
        const progress = Math.min(1, (time - started) / 520);
        moveMarker(L.latLng(
          start.lat + (target.lat - start.lat) * progress,
          start.lng + (target.lng - start.lng) * progress,
        ));
        if (progress < 1) frame = requestAnimationFrame(move);
      };
      frame = requestAnimationFrame(move);
    }

    if (showRange && position.altitudeKm && position.altitudeKm > 0) {
      const radius = 6371000 * Math.acos(6371 / (6371 + position.altitudeKm));
      range.current ??= L.circle(target, {
        radius, color: "#ffda99", weight: 1.5, fillOpacity: 0.08, interactive: false,
      }).addTo(instance);
      range.current.setLatLng(target).setRadius(radius);
    } else if (range.current) {
      range.current.remove();
      range.current = null;
    }

    if (following.current && instance.getZoom() > instance.getMinZoom()) {
      const safeArea = instance.getBounds().pad(-0.2);
      if (!safeArea.contains(target)) instance.panTo(target, { animate: false });
    }
    return () => cancelAnimationFrame(frame);
  }, [ready, position, showRange]);

  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
        fullscreenButton.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  return <div className={expanded ? css.expandedMap : css.mapShell}>
    <div className={css.mapControls}>
      <button type="button" aria-pressed={follow} onClick={() => {
        following.current = !follow;
        setFollow(!follow);
        if (!follow && position) map.current?.panTo([position.latitude, position.longitude], { animate: false });
      }}>Śledź ISS</button>
      <button type="button" aria-pressed={showRange} onClick={() => setShowRange(value => !value)}>Zasięg horyzontu</button>
      <button type="button" aria-pressed={showSites} onClick={() => setShowSites(value => !value)}>Kosmodromy</button>
      <button type="button" onClick={() => {
        following.current = false;
        setFollow(false);
        const instance = map.current;
        if (instance) instance.setView([0, 0], instance.getMinZoom(), { animate: false });
      }}>Cały świat</button>
      <button ref={fullscreenButton} type="button" aria-pressed={expanded} onClick={() => setExpanded(value => !value)}>
        {expanded ? "Zamknij pełny ekran" : "Pełny ekran"}
      </button>
    </div>
    {showSites && siteError && <p role="status" className={css.note}>Nie udało się pobrać kosmodromów. Wyłącz i włącz warstwę, aby spróbować ponownie.</p>}
    <div ref={host} className={css.leafletMap} aria-label="Interaktywna mapa ISS" />
  </div>;
}
