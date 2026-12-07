"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, ChevronRight, MoonStar, Radio, Rocket, Satellite } from "lucide-react";
import CoverImage from "@/components/article/CoverImage";
import { getCategoryInfo } from "@/lib/categories";
import type { NewsArticle } from "@/types";
import css from "./StationHome.module.css";

type Story = Pick<NewsArticle, "slug" | "title" | "image" | "category" | "publishedAt">;

const uranusStory = "skad-na-ksiezycach-urana-bierze-sie-dwutlenek-wegla-nowe-badanie-przybliza-naukowcow-do-rozwiazania-wieloletniej-zagadki";
const instruments = [
  { title: "Orbita ISS", detail: "Otwórz mapę przelotu", href: "/mapa", photo: "/images/ops-pads/iss.png", Icon: Satellite },
  { title: "Zorza polarna", detail: "Sprawdź aktywność", href: "/zorza", photo: "/images/ops-pads/aurora.jpg", Icon: Radio },
  { title: "Starty rakiet", detail: "Zobacz harmonogram", href: "/starty", photo: "/images/ops-pads/cape-slc-40.png", Icon: Rocket },
];
const cities = { "Gdańsk": [54.35,18.65], "Warszawa": [52.23,21.01], "Kraków": [50.06,19.94], "Wrocław": [51.11,17.04], "Poznań": [52.41,16.93], "Białystok": [53.13,23.17] };
type City = keyof typeof cities;

function SkyPlanner() {
  const [city,setCity] = useState<City>("Gdańsk");
  const [report,setReport] = useState("");
  const [busy,setBusy] = useState(false);
  async function check() {
    setBusy(true);
    setReport("");
    try {
      const [lat,lon] = cities[city];
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.search = new URLSearchParams({ latitude:String(lat), longitude:String(lon), daily:"sunset", hourly:"cloud_cover", timezone:"Europe/Warsaw", forecast_days:"1" }).toString();
      const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      const data = await response.json();
      const sunset = data.daily?.sunset?.[0];
      if (typeof sunset !== "string") throw new Error();
      const hour = data.hourly.time.indexOf(sunset.slice(0,10) + "T21:00");
      const clouds = data.hourly.cloud_cover[hour];
      setReport("Zachód Słońca " + sunset.slice(11,16) + (typeof clouds === "number" ? " · Zachmurzenie o 21:00: " + clouds + "%" : "") + " · Open-Meteo");
    } catch { setReport("Prognoza chwilowo niedostępna. Spróbuj ponownie."); }
    finally { setBusy(false); }
  }
  return <section className={css.planner}>
    <div><p className={css.eyebrow}><MoonStar size={15}/> Obserwacje</p><h2>Niebo dzisiaj</h2></div>
    <div className={css.forecast}><div className={css.controls}>
      <select aria-label="Miejscowość" value={city} disabled={busy} onChange={event=>{setCity(event.target.value as City);setReport("");}}>{Object.keys(cities).map(name=><option key={name}>{name}</option>)}</select>
      <button type="button" disabled={busy} onClick={check}>{busy ? "Pobieranie…" : "Sprawdź wieczór"} <ArrowRight size={16}/></button>
    </div><p aria-live="polite">{report || "Zachód Słońca i wieczorne zachmurzenie dla wybranego miasta."}</p></div>
  </section>;
}

export default function StationHome({ leads, articles, telemetry, toolsBase }: { leads: Story[]; articles: Story[]; telemetry: ReactNode; toolsBase: string }) {
  const [index,setIndex] = useState(0);
  const [instrument,setInstrument] = useState(0);
  const atlasSlugs = ["galaktyka-sombrero-decam-nowe-zdjecie-2026", uranusStory, "perseverance-wegiel-organiczny-mars-biosygnatura"];
  const atlas = atlasSlugs.map(slug => articles.find(a => a.slug === slug)).filter((a): a is Story => Boolean(a));
  const picks = atlas.length ? atlas : leads;
  const active = instruments[instrument];
  const viewer = useRef<HTMLDialogElement>(null);
  const [category,setCategory] = useState("all");
  const [limit,setLimit] = useState(6);
  const lead = picks[index] ?? picks[0];
  const uranus = lead?.slug === uranusStory;
  const photo = uranus ? "https://science.nasa.gov/wp-content/uploads/2024/05/webb-stsci-01hhfp5g5bxsc5m7dx6dg9yxmb.png?w=1120" : lead?.image;
  const credit = lead?.slug === atlasSlugs[0] ? "NSF NOIRLab / DECam / CTIO" : uranus ? "NASA, ESA, CSA, STScI" : lead?.slug === atlasSlugs[2] ? "NASA / JPL-Caltech / MSSS" : "";
  const date = (value:string) => new Date(value).toLocaleDateString("pl-PL",{day:"numeric",month:"short",year:"numeric",timeZone:"Europe/Warsaw"});
  const sections = Array.from(new Set(articles.map(a=>a.category)));
  const filtered = articles.filter(a=>category === "all" || a.category === category);
  return <div className={css.station}>
    <div className={css.wrap}>
      <div className={css.edition}>
        {lead && <section className={css.atlas} aria-label="Atlas kosmosu">
          <div className={css.atlasImage}><CoverImage key={lead.slug} src={photo || lead.image} alt="" fill priority={index===0} fallbackSeed={lead.slug} fallbackCategory={lead.category} sizes="(max-width: 860px) 100vw, 66vw" className={css.cover}/></div>
          <div className={css.atlasTop}><span>Atlas kosmosu</span><div aria-label="Wybór obiektu">{picks.map((item,i)=><button type="button" key={item.slug} aria-pressed={i===index} onClick={()=>setIndex(i)}>{["M104","Uran","Mars"][atlasSlugs.indexOf(item.slug)] || getCategoryInfo(item.category).label}</button>)}</div></div>
          <div className={css.atlasBody} aria-live="polite"><p className={css.eyebrow}>{getCategoryInfo(lead.category).label}</p>
          <h1><Link href={`/aktualnosci/${lead.slug}`}>{lead.slug===atlasSlugs[0] ? "Galaktyka Sombrero" : uranus ? "Księżyce Urana" : lead.slug===atlasSlugs[2] ? "Ślady życia na Marsie?" : lead.title}</Link></h1>
          <p className={css.deck}>{lead.title}</p>
          <Link className={css.read} href={`/aktualnosci/${lead.slug}`}>Czytaj artykuł <ArrowRight size={17}/></Link>
          </div>
          <div className="relative flex flex-wrap items-center justify-between gap-2 px-5 pb-4 text-[11px] text-white/85 sm:px-8">
            <span>{credit}</span><button type="button" onClick={()=>viewer.current?.showModal()} className="rounded-full border border-white/40 px-3 py-1.5">Powiększ zdjęcie</button>
          </div>
          <dialog ref={viewer} aria-label="Powiększone zdjęcie" className="fixed inset-0 m-auto w-[94vw] max-w-[1400px] rounded-xl bg-[#131017] p-4 text-white backdrop:bg-black/85">
            <div className="relative h-[70vh]"><CoverImage src={photo || lead.image} alt={lead.title} fill sizes="94vw" fallbackCategory={lead.category} fallbackSeed={lead.slug} className="object-contain"/></div>
            <div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs">{credit}</span><button type="button" onClick={()=>viewer.current?.close()} className="rounded-full bg-[#eedcf2] px-4 py-2 text-sm text-[#221828]">Zamknij</button></div>
          </dialog>
        </section>}
        <aside className={css.digest} aria-label="Najnowsze artykuły"><h2>Najnowsze</h2>{articles.filter(a=>a.slug!==lead?.slug).slice(0,3).map(a=><Link className={css.dispatch} key={a.slug} href={`/aktualnosci/${a.slug}`}><div className={css.mini}><CoverImage src={a.image} fill alt="" sizes="86px" fallbackCategory={a.category} fallbackSeed={a.slug} className={css.cover}/></div><div><small>{getCategoryInfo(a.category).label} · {date(a.publishedAt)}</small><h3>{a.title}</h3></div></Link>)}<Link className={css.archive} href="/aktualnosci">Archiwum artykułów <ArrowRight size={17}/></Link></aside>
      </div>
      <section id="centrum" className={css.console}><div className={css.consoleMenu}><h2>Centrum <br/>operacyjne</h2><div>{instruments.map(({title,Icon},i)=><button type="button" key={title} aria-pressed={instrument===i} onClick={()=>setInstrument(i)}><Icon size={20}/>{title}<ChevronRight size={16}/></button>)}</div></div>
        <div className={css.instrument} key={active.href} style={{backgroundImage:`linear-gradient(0deg,#0b0a15 1%,transparent 84%),url(${active.photo})`}}><div><p>{active.title}</p><Link className={css.read} href={toolsBase + active.href}>{active.detail} <ArrowRight size={16}/></Link></div></div>
        <div id="obserwacje" className={css.sky}><SkyPlanner/></div>
      </section>{telemetry}
      <section id="redakcja" className={css.section}><div className={css.head}><h2>Z redakcji</h2><Link href="/aktualnosci">Archiwum <ArrowRight size={15}/></Link></div>
        <div className={css.filters}>{["all",...sections].map(key=><button key={key} aria-pressed={key===category} onClick={()=>{setCategory(key);setLimit(6);}}>{key==="all" ? "Najnowsze" : getCategoryInfo(key).label}</button>)}</div>
        <div className={css.grid}>{filtered.slice(0,limit).map(a=><Link key={a.slug} className={css.story} href={`/aktualnosci/${a.slug}`}><div className={css.thumb}><CoverImage src={a.image} fill alt="" sizes="(max-width: 680px) 34vw, 32vw" fallbackSeed={a.slug} fallbackCategory={a.category} className={css.cover}/></div><div><p className={css.meta}>{getCategoryInfo(a.category).label} · {date(a.publishedAt)}</p><h3>{a.title}</h3></div></Link>)}</div>
        {filtered.length>limit && <button className={css.more} onClick={()=>setLimit(limit+6)}>Pokaż więcej artykułów <ArrowDown size={16}/></button>}
      </section>
    </div>
  </div>;
}
