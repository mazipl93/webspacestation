"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import s from "./EveningSky.module.css";

const Sky = dynamic(() => import("./HomeObservatory"), {
  ssr: false,
  loading: () => <div className={s.loading} role="status">Ładowanie mapy nieba…</div>,
});
const Planner = dynamic(() => import("./EveningSky"), {
  ssr: false,
  loading: () => <div className={s.loading} role="status">Ładowanie planera…</div>,
});

export default function SkySection() {
  const [active, setActive] = useState(false);
  const [planner, setPlanner] = useState(false);

  return (
    <section id="niebo" className={s.section} aria-labelledby="wss-sky-title">
      <div className={s.heading}>
        <div>
          <h2 id="wss-sky-title">Niebo nad Polską</h2>
          <p>Obróć niebo, wybierz miasto i sprawdź położenie Słońca, Księżyca oraz planet o wybranej godzinie.</p>
        </div>
        <Link className={s.openPlanetarium} href="/planetarium" prefetch={false}>
          Pełne Obserwatorium <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <div id="obserwacje" className={s.observatoryActions}>
        <button type="button" aria-expanded={active} onClick={() => setActive(!active)}>
          {active ? "Zamknij niebo 3D" : "Uruchom niebo 3D"}
        </button>
        <button type="button" aria-expanded={planner} onClick={() => setPlanner(!planner)}>
          {planner ? "Zamknij planer obserwacji" : "Pogoda i planer obserwacji"}
        </button>
      </div>
      {active && <Sky />}
      {planner && <Planner />}
    </section>
  );
}
