import Link from "next/link";
import type {Metadata} from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {atlasPageNumber,listAtlasCatalogue} from "@/lib/atlas/public-list";
import {atlasSearchText} from "@/lib/atlas/server";
import {ATLAS_CATEGORIES} from "@/lib/atlas/editorial";
import {ArrowUpRight} from "lucide-react";
import css from "@/components/atlas/AtlasExperience.module.css";
export const dynamic="force-dynamic";
type Props={searchParams:Promise<{q?:string;category?:string;page?:string}>};
function filters(params:Awaited<Props["searchParams"]>){
 const raw=typeof params.q==="string"?params.q.slice(0,120):"";
 const category=typeof params.category==="string"&&Object.hasOwn(ATLAS_CATEGORIES,params.category)?params.category:"";
 return {raw,category,page:atlasPageNumber(params.page),terms:atlasSearchText(raw).split(" ").filter(Boolean)};
}
function catalogueHref(raw:string,category:string,page:number){
 const params=new URLSearchParams();if(raw)params.set("q",raw);if(category)params.set("category",category);if(page>1)params.set("page",String(page));
 const query=params.toString();return "/atlas"+(query?"?"+query:"");
}
export async function generateMetadata({searchParams}:Props):Promise<Metadata>{
 const {raw,category,page}=filters(await searchParams);
 const url=catalogueHref(raw,category,page);
 const title="Katalog obiektów Atlasu Wszechświata";
 const description="Wyszukaj w Atlasie kosmosu gwiazdy, planety, galaktyki i mgławice. Poznaj ich położenie, parametry i zdjęcia.";
 return {title,description,openGraph:{title,description,url,images:["/social/home.jpg"],locale:"pl_PL",type:"website"},alternates:{canonical:url},...(raw?{robots:{index:false,follow:true}}:{})};
}
export default async function AtlasCatalogue({searchParams}:Props){
 const {raw,category,page,terms}=filters(await searchParams);
 const result=await listAtlasCatalogue(category,terms,page).catch(error=>{console.error("[atlas-catalogue]",error);return null});
 const entries=result?.cards;
 const href=(n:number)=>catalogueHref(raw,category,n);
 return <><Navbar/><main className={css.experience}><header className={css.catalogueHero}><Link href="/atlas-kosmosu" className={css.back}>← Wróć do działów Atlasu</Link><p className={css.kicker}>Web Space Station / Atlas</p><h1>Odkrywaj Wszechświat.</h1><p>Od bliskich planet do najodleglejszych galaktyk. Prawdziwe obrazy misji kosmicznych, skala, historie odkryć i dane naukowe.</p></header>
 <form className={css.catalogueTools} action="/atlas"><input name="q" type="search" defaultValue={raw} maxLength={120} placeholder="Szukaj nazwy lub oznaczenia, np. M31" aria-label="Nazwa lub oznaczenie"/><select name="category" aria-label="Kategoria" defaultValue={category}><option value="">Wszystkie obiekty</option>{Object.entries(ATLAS_CATEGORIES).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button>Szukaj</button></form>
 <section className={css.section}>{!entries?<p>Katalog jest chwilowo niedostępny.</p>:!entries.length?<p>{raw||category||page>1?"Brak wyników.":"Pierwsze obiekty są w przygotowaniu."}</p>:<><p className={css.muted}>Obiekty Atlasu · strona {page}</p><div className={css.catalogueGrid}>{entries.map(item=><Link key={item.slug} href={`/atlas/${item.category}/${item.slug}`} className={css.objectTile}>{item.image&&<img src={item.image.url} alt="" loading="lazy"/>}<div><small>{ATLAS_CATEGORIES[item.category]}</small><h2>{item.name}</h2><p>{item.summary}</p><span>Eksploruj <ArrowUpRight size={16}/></span></div></Link>)}</div></>}
 {(page>1||result?.hasNext)&&<nav className={css.cataloguePagination} aria-label="Strony katalogu">{page>1&&<Link href={href(page-1)}>Poprzednia</Link>}<span>{page}</span>{result?.hasNext&&<Link href={href(page+1)}>Następna</Link>}</nav>}</section></main><Footer/></>;
}
