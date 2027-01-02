import {ngc595Card} from "@/lib/atlas/ngc595";
import { cache } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {publishedAtlasEntry} from "@/lib/atlas/public-cache";
import AtlasPhoto from "@/components/atlas/AtlasPhoto";
import AtlasScale from "@/components/atlas/AtlasScale";
import AtlasObservation from "@/components/atlas/AtlasObservation";
import AtlasMovingObservation from "@/components/atlas/AtlasMovingObservation";

import {effectiveObservation,effectiveCrop} from "@/lib/atlas/observation-defaults";
import type {CSSProperties} from "react";
import {atlasHeroImage} from "@/lib/atlas/hero-image";
import { atlasChapters } from "@/lib/atlas/chapters";
import { ArrowDown, ArrowLeft, ArrowUpRight } from "lucide-react";
import css from "@/components/atlas/AtlasExperience.module.css";
import { ATLAS_CATEGORIES } from "@/lib/atlas/editorial";

export const dynamic = "force-dynamic";
type Props = {params: Promise<{category:string; slug:string}>};

const getPublished = cache(async (category:string,slug:string)=>{
 const entry=await publishedAtlasEntry(slug);
 if(!entry&&category===ngc595Card.category&&slug===ngc595Card.draft.slug)return ngc595Card;
 return entry?.category===category?entry:null;
});

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {category,slug}=await params;
  const found=await getPublished(category,slug);
  if (!found) return {};
  const {draft} = found;
  const title = draft.name;
  const description = draft.summary;
  const url = "/atlas/" + category + "/" + slug;
  const image = atlasHeroImage(slug, draft.image)?.url || draft.image?.url || "/opengraph-image";
  return {
    title, description, alternates: {canonical: url},
    openGraph: {title, description, url, type: "website", locale: "pl_PL",
      siteName: "Web Space Station", images: [{url: image, alt: title}]},
    twitter: {card: "summary_large_image", title, description, images: [image]},
  };
}

export default async function AtlasObjectPage({params}: Props) {
 const {category,slug}=await params;const found=await getPublished(category,slug);if(!found)notFound();
 const {draft,revision}=found;const chapters=atlasChapters(draft);const config=effectiveObservation(draft);const sky=config.kind==="fixed"?{...config,slug}:null;const moving=config.kind==="moving"?{...config,slug}:null;const trackIss=config.kind==="iss";const crop=effectiveCrop(draft);
 const photos=[...(draft.image?[{...draft.image,title:draft.name}]:[]),...chapters.flatMap(c=>c.image?[{...c.image,title:c.title}]:[])];
 const cover=atlasHeroImage(slug,draft.image);const wideM31=cover&&cover.url!==draft.image?.url?{...cover,title:draft.name}:null;
 const hero=wideM31??photos[0];const heroPhotos=wideM31?[wideM31,...photos]:photos;
 const metrics=revision.measurements.filter(row=>row.value!==null);const radius=metrics.find(row=>row.parameter==="Promień średni"&&row.unit==="km")?.value;
 return <><Navbar/><main className={css.experience}>
 <header className={`${css.objectHero} ${draft.image?"":css.noHeroImage} ${wideM31?css.andromedaHero:""}`} style={{"--hero-x":crop.desktopX+"%","--hero-y":crop.desktopY+"%","--hero-mobile-x":crop.mobileX+"%","--hero-mobile-y":crop.mobileY+"%","--hero-zoom":crop.zoom} as CSSProperties}>{draft.image&&<AtlasPhoto photos={heroPhotos} mode="hero" priority/>}<div className={css.heroContent}><Link href="/atlas" className={css.back}><ArrowLeft size={16}/> Atlas Wszechświata</Link><p className={css.kicker}>{ATLAS_CATEGORIES[draft.category]}{draft.aliases.length>0&&" / "+draft.aliases.slice(0,2).join(" · ")}</p><h1>{draft.name}</h1><p className={css.heroSummary}>{draft.summary}</p><a className={css.explore} href="#odkrywaj">Rozpocznij eksplorację <ArrowDown size={18}/></a></div>{draft.image&&<a href={hero.sourceUrl} className={css.heroCredit} target="_blank" rel="noreferrer">{hero.credit} · {hero.license}</a>}</header>
 <nav id="odkrywaj" className={css.chapterNav} aria-label="Rozdziały">{chapters.length>0&&<a href="#historia">Historia obiektu</a>}{(sky||moving||trackIss)&&<a href="#obserwacja">{trackIss?"Śledzenie ISS":"Mapa nieba"}</a>}<a href="#parametry">Parametry</a>{photos.length>0&&<a href="#galeria">Galeria</a>}<a href="#zrodla">Źródła</a></nav>
 {metrics.length>0&&<section className={css.metrics}>{metrics.slice(0,4).map(row=><div key={row.id}><small>{row.parameter}</small><strong>{row.value?.toLocaleString("pl-PL",{maximumFractionDigits:4})} <span>{row.unit}</span></strong></div>)}</section>}
 {radius!=null&&radius>0&&<AtlasScale name={draft.name} radius={radius}/>}
 {chapters.length>0&&<section id="historia" className={`${css.section} ${css.contents}`}><p className={css.kicker}>Przewodnik po obiekcie</p><h2>Odkryj historię</h2><ol>{chapters.map((c,i)=><li key={i}><a href={`#rozdzial-${i+1}`}><span>{String(i+1).padStart(2,"0")}</span>{c.title}<ArrowUpRight size={16}/></a></li>)}</ol></section>}
 {chapters.map((chapter,i)=><section key={i} id={`rozdzial-${i+1}`} className={`${css.chapter} ${chapter.image?css.withPhoto:css.textChapter}`}><div className={css.chapterText}><p className={css.kicker}>Rozdział {String(i+1).padStart(2,"0")}</p><h2>{chapter.title}</h2>{chapter.body.split(/\n\s*\n/).filter(Boolean).map((p,j)=><p key={j} className={css.paragraph}>{p}</p>)}</div>{chapter.image&&<AtlasPhoto photos={photos} index={photos.findIndex(p=>p.url===chapter.image?.url)}/>}</section>)}
 {photos.length>0&&<section id="galeria" className={css.section}><p className={css.kicker}>Archiwum obserwacji</p><h2>Zobacz z bliska</h2><p className={css.muted}>Otwórz zdjęcie, przełączaj ujęcia i powiększaj szczegóły. Zdjęcia naukowe mogą wykorzystywać umowne barwy.</p><div className={css.galleryGrid}>{photos.map((_,i)=><AtlasPhoto key={i} photos={photos} index={i} mode="gallery"/>)}</div></section>}
 <section id="parametry" className={css.section}><p className={css.kicker}>Karta naukowa</p><h2>Parametry i pomiary</h2><dl className={css.dataGrid}>{revision.measurements.map(row=><div key={row.id}><dt>{row.parameter}</dt><dd className={css.dataValue}>{row.value===null?"Nie ustalono":`${row.value.toLocaleString("pl-PL",{maximumFractionDigits:12})} ${row.unit??""}`}</dd>{(row.uncertaintyLow!==null||row.uncertaintyHigh!==null)&&<dd className={css.muted}>Niepewność {row.uncertaintyLow===null?"":`−${row.uncertaintyLow.toLocaleString("pl-PL",{maximumFractionDigits:12})}`} {row.uncertaintyHigh===null?"":`+${row.uncertaintyHigh.toLocaleString("pl-PL",{maximumFractionDigits:12})}`} {row.unit}</dd>}{row.qualification&&<dd className={css.muted}>{row.qualification}</dd>}{row.sourceUrl&&<dd><a href={row.sourceUrl} target="_blank" rel="noreferrer">Źródło pomiaru <ArrowUpRight size={13}/></a></dd>}</div>)}</dl></section>
 {((sky&&sky.observing?.equipment!=="off")||trackIss||["ksiezyc","merkury","wenus","mars","jowisz","saturn","uran","neptun"].includes(slug))&&<section className={css.section}><Link href={"/obserwatorium?target="+encodeURIComponent(trackIss?"iss":slug)} style={{display:"inline-block",padding:"14px 20px",border:"1px solid currentColor"}}>Pokaż na niebie w WSS Observatory ↗</Link>{" "}<a href={"intent://sky?target="+encodeURIComponent(trackIss?"iss":slug)+"#Intent;scheme=wssobservatory;package=pl.webspacestation.observatory;S.browser_fallback_url="+encodeURIComponent("https://webspacestation.pl/obserwatorium?target="+encodeURIComponent(trackIss?"iss":slug))+";end"} style={{display:"inline-block",padding:"14px 20px",border:"1px solid currentColor"}}>Otwórz na Androidzie</a></section>}
 {sky&&<AtlasObservation target={sky} name={draft.name}/>}
 {moving&&<AtlasMovingObservation target={moving} name={draft.name}/>}
 {trackIss&&<section id="obserwacja" className={css.section}><p className={css.kicker}>Orbita okołoziemska</p><h2>Śledź ISS na żywo</h2><p className={css.paragraph}>Stacja szybko przemieszcza się po niebie. Zamiast statycznej mapy gwiazd użyj dedykowanego narzędzia śledzenia orbity.</p><Link className={css.explore} href="/sledziss">Otwórz tracker ISS <ArrowUpRight size={18}/></Link></section>}
 <section id="zrodla" className={css.section}><p className={css.kicker}>Dokumentacja</p><h2>Źródła naukowe</h2><ul className={css.sources}>{draft.sources.map((s,i)=><li key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.label}<ArrowUpRight size={16}/></a></li>)}</ul><p className={css.muted}>Aktualizacja: {new Date(revision.createdAt).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw"})}</p><Link className={css.explore} href="/atlas">Odkrywaj kolejne obiekty <ArrowUpRight size={18}/></Link></section>
 </main><Footer/></>;
}