import Link from "next/link";
import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { prisma } from "@/lib/prisma";
import { atlasSearchText } from "@/lib/atlas/server";
import { ATLAS_CATEGORIES,parseAtlasDraft } from "@/lib/atlas/editorial";
import {ArrowUpRight} from "lucide-react";
import css from "@/components/atlas/AtlasExperience.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Katalog obiektów Atlasu Wszechświata",
  alternates: { canonical: "/atlas" },
};

export default async function AtlasCatalogue({searchParams}:{searchParams:Promise<{q?:string;category?:string;page?:string}>}) {
 const params=await searchParams;const raw=typeof params.q==="string"?params.q.slice(0,120):"";const category=typeof params.category==="string"&&Object.hasOwn(ATLAS_CATEGORIES,params.category)?params.category:"";const page=Math.min(1000,Math.max(1,parseInt(params.page??"1",10)||1));const take=24;const terms=atlasSearchText(raw).split(" ").filter(Boolean);
 const entries=await prisma.atlasEntry.findMany({where:{...(category?{category}:{}),publishedRevision:{is:{AND:terms.map(term=>({searchText:{contains:term}}))}}},orderBy:[{category:"asc"},{slug:"asc"}],select:{slug:true,category:true,publishedRevision:{select:{content:true}}},skip:(page-1)*take,take:take+1}).catch(()=>null);
 const href=(n:number)=>"/atlas?"+new URLSearchParams({q:raw,category,page:String(n)}).toString();
 return <><Navbar/><main className={css.experience}><header className={css.catalogueHero}><Link href="/atlas-kosmosu" className={css.back}>← Wróć do działów Atlasu</Link><p className={css.kicker}>Web Space Station / Atlas</p><h1>Odkrywaj Wszechświat.</h1><p>Od bliskich planet do najodleglejszych galaktyk. Prawdziwe obrazy misji kosmicznych, skala, historie odkryć i dane naukowe.</p></header>
 <form className={css.catalogueTools} action="/atlas"><input name="q" type="search" defaultValue={raw} maxLength={120} placeholder="Szukaj nazwy lub oznaczenia, np. M31" aria-label="Nazwa lub oznaczenie"/><select name="category" aria-label="Kategoria" defaultValue={category}><option value="">Wszystkie obiekty</option>{Object.entries(ATLAS_CATEGORIES).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button>Szukaj</button></form>
 <section className={css.section}>{!entries?<p>Katalog jest chwilowo niedostępny.</p>:!entries.length?<p>{raw||category?"Brak wyników.":"Pierwsze obiekty są w przygotowaniu."}</p>:<><p className={css.muted}>Obiekty Atlasu · strona {page}</p><div className={css.catalogueGrid}>{entries.slice(0,take).flatMap(entry=>{try{const item=parseAtlasDraft(entry.publishedRevision?.content);return [<Link key={entry.slug} href={`/atlas/${entry.category}/${entry.slug}`} className={css.objectTile}>{item.image&&<img src={item.image.url} alt="" loading="lazy"/>}<div><small>{ATLAS_CATEGORIES[item.category]}</small><h2>{item.name}</h2><p>{item.summary}</p><span>Eksploruj <ArrowUpRight size={16}/></span></div></Link>];}catch{return [];}})}</div></>}
 {(page>1||(entries?.length??0)>take)&&<nav className={css.cataloguePagination} aria-label="Strony katalogu">{page>1&&<Link href={href(page-1)}>Poprzednia</Link>}<span>{page}</span>{(entries?.length??0)>take&&<Link href={href(page+1)}>Następna</Link>}</nav>}</section></main><Footer/></>;
}