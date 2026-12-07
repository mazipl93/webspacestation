"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, MoonStar, Radio, Rocket, Satellite } from "lucide-react";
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
  const [category,setCategory] = useState("all");
  const [limit,setLimit] = useState(6);
  const lead = leads[index] ?? leads[0];
  const uranus = lead?.slug === uranusStory;
  const date = (value:string) => new Date(value).toLocaleDateString("pl-PL",{day:"numeric",month:"short",year:"numeric",timeZone:"Europe/Warsaw"});
  const sections = Array.from(new Set(articles.map(a=>a.category)));
  const filtered = articles.filter(a=>category === "all" || a.category === category);
  return <div className={css.station}>
    <div className={css.wrap}>
      {lead && <section className={css.feature} aria-label="Wyróżnione artykuły">
        <div className={css.photo}><CoverImage key={lead.slug} src={uranus ? "https://science.nasa.gov/wp-content/uploads/2024/05/webb-stsci-01hhfp5g5bxsc5m7dx6dg9yxmb.png?w=1120" : lead.image} alt={uranus ? "Uran i jego pierścienie w podczerwieni" : ""} fill priority={index===0} fallbackSeed={lead.slug} fallbackCategory={lead.category} sizes="(max-width: 700px) 100vw, 58vw" className={uranus ? css.planet : css.cover}/>
          {uranus && <a className={css.credit} href="https://science.nasa.gov/solar-system/resources/resource-packages/ice-giant-resources/">JWST / NASA, ESA, CSA, STScI</a>}
        </div>
        <div className={css.lead} aria-live="polite"><p className={css.eyebrow}>{getCategoryInfo(lead.category).label} <span> / </span> {date(lead.publishedAt)}</p>
          <h1><Link href={`/aktualnosci/${lead.slug}`}>{uranus ? "Skąd na księżycach Urana bierze się dwutlenek węgla?" : lead.title}</Link></h1>
          <Link className={css.read} href={`/aktualnosci/${lead.slug}`}>Czytaj artykuł <ArrowRight size={17}/></Link>
        </div>
        {leads.length>1 && <div className={css.pager}><button aria-label="Poprzedni artykuł" onClick={()=>setIndex((index+leads.length-1)%leads.length)}><ChevronLeft/></button><span>{index+1} / {leads.length}</span><button aria-label="Następny artykuł" onClick={()=>setIndex((index+1)%leads.length)}><ChevronRight/></button></div>}
      </section>}
      {articles.length>1 && <aside className={css.latest} aria-label="Najnowsze artykuły"><strong>Najnowsze</strong>{articles.filter(a=>a.slug!==lead?.slug).slice(0,2).map(a=><Link key={a.slug} href={`/aktualnosci/${a.slug}`}>{a.title}</Link>)}</aside>}
      <nav className={css.jump} aria-label="Sekcje strony"><a href="#centrum">Centrum operacyjne</a><a href="#obserwacje">Niebo dzisiaj</a><a href="#redakcja">Artykuły <ArrowDown size={13}/></a></nav>
      <section id="centrum" className={css.section}><h2>Centrum operacyjne</h2><div className={css.tools}>{instruments.map(({title,detail,href,photo,Icon})=><Link className={css.tool} href={toolsBase + href} key={href} style={{backgroundImage:`linear-gradient(90deg,rgba(5,12,23,.94) 5%,rgba(5,12,23,.50) 65%,rgba(5,12,23,.18)),url(${photo})`}}><Icon size={20}/><strong>{title}</strong><span>{detail} <ArrowRight size={14}/></span></Link>)}</div>{telemetry}</section>
      <div id="obserwacje" className={css.anchor}><SkyPlanner/></div>
      <section id="redakcja" className={css.section}><div className={css.head}><h2>Z redakcji</h2><Link href="/aktualnosci">Archiwum <ArrowRight size={15}/></Link></div>
        <div className={css.filters}>{["all",...sections].map(key=><button key={key} aria-pressed={key===category} onClick={()=>{setCategory(key);setLimit(6);}}>{key==="all" ? "Najnowsze" : getCategoryInfo(key).label}</button>)}</div>
        <div className={css.grid}>{filtered.slice(0,limit).map(a=><Link key={a.slug} className={css.story} href={`/aktualnosci/${a.slug}`}><div className={css.thumb}><CoverImage src={a.image} fill alt="" sizes="(max-width: 680px) 34vw, 32vw" fallbackSeed={a.slug} fallbackCategory={a.category} className={css.cover}/></div><div><p className={css.meta}>{getCategoryInfo(a.category).label} · {date(a.publishedAt)}</p><h3>{a.title}</h3></div></Link>)}</div>
        {filtered.length>limit && <button className={css.more} onClick={()=>setLimit(limit+6)}>Pokaż więcej artykułów <ArrowDown size={16}/></button>}
      </section>
    </div>
  </div>;
}
