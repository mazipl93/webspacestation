"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ATLAS_CATEGORIES, type AtlasDraft } from "@/lib/atlas/editorial";
import { ATLAS_PATH } from "@/lib/atlas/catalog";
import { ArrowDown, ArrowRight, ChevronRight, MoonStar, ScanLine, Radio, Rocket, Satellite } from "lucide-react";
import CoverImage from "@/components/article/CoverImage";
import { getCategoryInfo } from "@/lib/categories";
import type { NewsArticle } from "@/types";
import EveningSky from "./EveningSky";
import orbit from "./OrbitHome.module.css";
import css from "./StationHome.module.css";

type Story = Pick<NewsArticle, "slug" | "title" | "image" | "category" | "publishedAt">;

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
    <div><p className={css.eyebrow}><MoonStar size={15}/> Obserwacje</p><h2>Pogoda do obserwacji</h2></div>
    <div className={css.forecast}><div className={css.controls}>
      <select aria-label="Miejscowość" value={city} disabled={busy} onChange={event=>{setCity(event.target.value as City);setReport("");}}>{Object.keys(cities).map(name=><option key={name}>{name}</option>)}</select>
      <button type="button" disabled={busy} onClick={check}>{busy ? "Pobieranie…" : "Sprawdź wieczór"} <ArrowRight size={16}/></button>
    </div><p aria-live="polite">{report || "Zachód Słońca i wieczorne zachmurzenie dla wybranego miasta."}</p></div>
  </section>;
}

function PhotoExplorer({ photo, title, caption, credit }: { photo: string; title: string; caption: string; credit: string }) {
  const viewer = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  function magnify(level: number, x = 0.5, y = 0.5) {
    setZoom(level);
    requestAnimationFrame(() => {
      const area = viewport.current;
      if (area) area.scrollTo(x * area.scrollWidth - area.clientWidth / 2, y * area.scrollHeight - area.clientHeight / 2);
    });
  }
  return <>
    <button type="button" aria-label="Obejrzyj zdjęcie z bliska" onClick={() => viewer.current?.showModal()} className="group relative mx-auto my-2 flex min-h-24 items-center justify-center gap-3 self-center rounded-full px-4 text-white">
      <span className="relative grid size-14 place-items-center rounded-full border border-white/65 bg-black/35 transition-transform group-hover:scale-110 motion-reduce:transition-none"><ScanLine size={24}/></span>
      <span className="rounded-full bg-black/60 px-3 py-2 text-xs font-semibold tracking-wide">Zobacz z bliska</span>
    </button>
    <dialog ref={viewer} onClose={() => setZoom(1)} aria-label={title} className="fixed inset-0 m-auto max-h-[95dvh] w-[96vw] max-w-[1180px] overflow-auto rounded-md border border-white/20 bg-[var(--wss-editorial)] p-3 text-white backdrop:bg-black/90 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3"><strong>{title}</strong><button type="button" onClick={() => viewer.current?.close()} className="rounded-full border border-white/40 px-4 py-2 text-sm">Zamknij</button></div>
      <div ref={viewport} tabIndex={0} aria-label="Zdjęcie. Po powiększeniu możesz przesuwać kadr." className="h-[52dvh] overflow-auto overscroll-contain rounded-lg bg-black sm:h-[62dvh]">
        <button type="button" aria-label={zoom === 1 ? "Powiększ wybrany fragment" : "Przywróć cały kadr"} style={{width: zoom * 100 + "%", height: zoom * 100 + "%", cursor: zoom === 1 ? "zoom-in" : "zoom-out"}} className="block" onClick={event => {
          const box = event.currentTarget.getBoundingClientRect();
          magnify(zoom === 1 ? 2 : 1, event.detail ? (event.clientX - box.left) / box.width : 0.5, event.detail ? (event.clientY - box.top) / box.height : 0.5);
        }}><img src={photo} alt={title} className="size-full object-contain" draggable={false}/></button>
      </div>
      <div className="my-3 flex items-center justify-between gap-2"><small className="text-white/70">{credit}</small><div className="flex shrink-0 rounded-full border border-white/30 p-1">{[1,2,3].map(level => <button key={level} type="button" aria-pressed={zoom === level} onClick={() => magnify(level)} className="min-h-10 min-w-10 rounded-full text-sm aria-pressed:bg-[var(--wss-paper)] aria-pressed:text-black">{level}×</button>)}</div></div>
      {caption && <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--wss-text)]">{caption}</p>}
    </dialog>
  </>;
}

export type HomeAtlasObject = Pick<AtlasDraft, "name" | "slug" | "category" | "summary" | "image">;

export default function StationHome({ articles, atlasObjects, telemetry, toolsBase }: { articles: Story[]; atlasObjects: HomeAtlasObject[]; telemetry: ReactNode; toolsBase: string }) {
  const [instrument,setInstrument] = useState(0);
  const lead = atlasObjects.find(object => object.slug === "m104" && object.image) ?? atlasObjects.find(object => object.image) ?? atlasObjects[0];
  const objectStories = atlasObjects.filter(object => object.slug !== lead?.slug).slice(0, 4);
  const atlasHref = (object: HomeAtlasObject) => `/atlas/${object.category}/${object.slug}`;
  const latest = [...articles].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const story = latest[0];

  const active = instruments[instrument];
  const [category,setCategory] = useState("all");
  const [limit,setLimit] = useState(6);
  const date = (value:string) => new Date(value).toLocaleDateString("pl-PL",{day:"numeric",month:"short",year:"numeric",timeZone:"Europe/Warsaw"});
  const sections = Array.from(new Set(articles.map(a=>a.category)));
  const filtered = articles.filter(a=>category === "all" || a.category === category);
  return <div className={css.station}>
    <div className={css.wrap}>
      <div className={css.orbitalIntro}>
        <div className={css.orbitalScene}>
          <div className={css.orbitalPanorama} aria-hidden="true"/>
          <div className={`${css.atlasOpening} ${!lead ? css.atlasOpeningEmpty : ""}`}>
        {lead && <section id="atlas" className={`${css.atlas} ${css.topAtlas} ${orbit.anchor}`} aria-label="Atlas kosmosu">
          {lead.image && <div className={css.atlasImage}><CoverImage key={lead.slug} src={lead.image.url} alt="" fill priority suppressFallback sizes="(max-width: 860px) 100vw, 66vw" className={css.cover}/></div>}
          <div className={css.atlasTop}><span>Atlas kosmosu</span></div>
          {lead.image && <PhotoExplorer photo={lead.image.url} title={lead.name} credit={lead.image.credit} caption={lead.summary}/>}
          <div className={css.atlasBody}><p className={css.eyebrow}>{ATLAS_CATEGORIES[lead.category]}</p>
          <h1 className={orbit.atlasTitle}><Link href={atlasHref(lead)}>{lead.name}</Link></h1>
          <p className={css.deck}>{lead.summary}</p>
          <Link className={css.read} href={atlasHref(lead)}>Poznaj obiekt <ArrowRight size={17}/></Link>
          </div>
          {lead.image && <div className="relative flex flex-wrap items-center justify-between gap-2 px-5 pb-4 text-[11px] text-white/85 sm:px-8">
            <a href={lead.image.sourceUrl}>{lead.image.credit} · {lead.image.license}</a>
          </div>}
        </section>}
        <aside className={`${css.digest} ${css.paperDigest}`} aria-label="Z Atlasu kosmosu"><div className={css.paperDigestHeader}><h2>Z Atlasu kosmosu</h2></div><div className={css.paperDigestList}>
          {!lead && <p className={css.paperEmpty}>Katalog jest w przygotowaniu. Pierwsze obiekty pojawią się po weryfikacji redakcyjnej.</p>}
          {objectStories.map(object=><Link className={`${css.dispatch} ${css.panoramaDispatch}`} data-object={object.slug} key={object.slug} href={atlasHref(object)}>
            {object.image && <div className={css.dispatchPanorama}><CoverImage src={object.image.url} fill alt="" sizes="(max-width: 860px) 90vw, 32vw" suppressFallback className={css.cover}/></div>}
            <div className={css.dispatchCaption}><small>{ATLAS_CATEGORIES[object.category]}</small><h3>{object.name}</h3></div>
          </Link>)}
          </div>
          <Link className={css.archive} href={ATLAS_PATH}>Otwórz cały Atlas <ArrowRight size={17}/></Link>
        </aside>
          </div>
          <p className={css.skyCredit}>
            <a href="https://www.eso.org/public/images/eso1804a/" title="Lupus 3, fotografia ESO/R. Colombari">ESO/R. Colombari</a>
            · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <span title="Kadrowanie i przyciemnienie fotografii">zmodyfikowano</span>
          </p>
        </div>
        <nav className={orbit.quickLinks} aria-label="Sekcje strony"><a href="#niebo">Niebo nad Polską</a><Link href={ATLAS_PATH}>Atlas kosmosu</Link><a href="#centrum">Centrum operacyjne</a><a href="#redakcja">Artykuły</a></nav>
      </div>
      <div id="niebo" className={orbit.anchor}><EveningSky/></div>
      {story && <section className={css.newsEdition} aria-label="Najnowsze publikacje">
{story && <Link className={orbit.feature} href={`/aktualnosci/${story.slug}`}>
              <div className={orbit.featureImage}>
                <CoverImage src={story.image} alt="" fill sizes="(max-width: 760px) 96vw, 42vw" fallbackSeed={story.slug} fallbackCategory={story.category} className={css.cover}/>
                <span className={orbit.latestLabel}>Najnowszy artykuł</span>
              </div>
              <div><small>{getCategoryInfo(story.category).label} · {date(story.publishedAt)}</small><h2>{story.title}</h2><span>Czytaj artykuł <ArrowRight size={16}/></span></div>
            </Link>}
{latest.length > 1 && <section className={orbit.recent} aria-labelledby="recent-title">
          <div className={orbit.recentHeader}>
            <h2 id="recent-title">Z ostatnich publikacji</h2>
            <Link href="/aktualnosci">Archiwum <ArrowRight size={15} aria-hidden="true"/></Link>
          </div>
          <ul className={orbit.recentGrid}>
            {latest.slice(1,4).map(article=><li key={article.slug}>
              <Link href={`/aktualnosci/${article.slug}`} className={orbit.recentLink}>
                <div className={orbit.recentThumb}><CoverImage src={article.image} fill alt="" sizes="56px" fallbackCategory={article.category} fallbackSeed={article.slug} className={css.cover}/></div>
                <div>
                  <small>{getCategoryInfo(article.category).label}</small>
                  <h3>{article.title}</h3>
                </div>
              </Link>
            </li>)}
          </ul>
        </section>}
      </section>}
      <section id="centrum" className={`${css.console} ${orbit.anchor}`}><div className={css.consoleMenu}><h2>Centrum <br/>operacyjne</h2><div>{instruments.map(({title,Icon},i)=><button type="button" key={title} aria-pressed={instrument===i} onClick={()=>setInstrument(i)}><Icon size={20}/>{title}<ChevronRight size={16}/></button>)}</div></div>
        <div className={css.instrument} key={active.href} style={{backgroundImage:`linear-gradient(0deg,#151a1e 1%,transparent 84%),url(${active.photo})`}}><div><p>{active.title}</p><Link className={css.read} href={toolsBase + active.href}>{active.detail} <ArrowRight size={16}/></Link></div></div>
        <div id="obserwacje" className={css.sky}><SkyPlanner/></div>
      </section>{telemetry}
      <section id="redakcja" className={`${css.section} ${orbit.anchor}`}><div className={css.head}><h2>Z redakcji</h2><Link href="/aktualnosci">Archiwum <ArrowRight size={15}/></Link></div>
        <div className={css.filters}>{["all",...sections].map(key=><button key={key} aria-pressed={key===category} onClick={()=>{setCategory(key);setLimit(6);}}>{key==="all" ? "Najnowsze" : getCategoryInfo(key).label}</button>)}</div>
        <div className={css.grid}>{filtered.slice(0,limit).map(a=><Link key={a.slug} className={css.story} href={`/aktualnosci/${a.slug}`}><div className={css.thumb}><CoverImage src={a.image} fill alt="" sizes="(max-width: 680px) 34vw, 32vw" fallbackSeed={a.slug} fallbackCategory={a.category} className={css.cover}/></div><div><p className={css.meta}>{getCategoryInfo(a.category).label} · {date(a.publishedAt)}</p><h3>{a.title}</h3></div></Link>)}</div>
        {filtered.length>limit && <button className={css.more} onClick={()=>setLimit(limit+6)}>Pokaż więcej artykułów <ArrowDown size={16}/></button>}
      </section>
    </div>
  </div>;
}
