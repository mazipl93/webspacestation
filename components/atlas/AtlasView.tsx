import Link from "next/link";
import { atlasGroups, ATLAS_PATH } from "@/lib/atlas/catalog";
import { ATLAS_CATEGORIES, parseAtlasDraft, type AtlasDraft } from "@/lib/atlas/editorial";
import { atlasRegion } from "@/lib/atlas/regions";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";
import { getSiteUrl } from "@/lib/site-url";
import css from "./AtlasView.module.css";

const atlasCover={url:"https://cdn.eso.org/images/wallpaper4/eso1233a.jpg",source:"https://www.eso.org/public/images/eso1233a/",credit:"ESO",label:"Barnard 59 · Mgławica Fajka",position:"center 48%"};
type Group=(typeof atlasGroups)[number];
const groupPath=(group:Group)=>ATLAS_PATH+"/"+group.slug;
const nasa="https://assets.science.nasa.gov/dynamicimage/assets/science/";
const images: Record<string,{url:string;source:string;credit:string;label:string;position:string}>={
 "bliski-kosmos":{url:"https://www.nasa.gov/wp-content/uploads/2023/03/s131e011050.jpg?w=1041",source:"https://www.nasa.gov/image-article/international-space-station-45/",credit:"NASA / STS-131",label:"ISS nad Ziemią",position:"center 35%"},
 "uklad-sloneczny":{url:nasa+"psd/photojournal/pia/pia04/pia04866/PIA04866.jpg?fit=clip&h=1000&w=1000",source:"https://science.nasa.gov/photojournal/cassini-jupiter-portrait/",credit:"NASA/JPL/Space Science Institute",label:"Jowisz, Cassini",position:"center 30%"},
 "droga-mleczna":{url:nasa+"missions/webb/science/2022/07/STScI-01GA6KKWG229B16K4Q38CH3BXS.png?fit=clip&w=1600&h=1000",source:"https://science.nasa.gov/asset/webb/cosmic-cliffs-in-the-carina-nebula-nircam-image/",credit:"NASA, ESA, CSA, STScI",label:"NGC 3324, JWST",position:"center"},
 "gleboki-kosmos":{url:nasa+"missions/webb/science/2022/07/STScI-01G8H1K2BCNATEZSKVRN9Z69SR.png?fit=clip&w=1200&h=1200",source:"https://science.nasa.gov/asset/webb/webbs-first-deep-field-nircam-image/",credit:"NASA, ESA, CSA, STScI",label:"SMACS 0723, JWST",position:"center"}
};
const solarOrder=["slonce","merkury","wenus","mars","jowisz","saturn","uran","neptun","pluton","io","europa","ganimedes","kallisto","tytan","enceladus"];
const order=(a:AtlasDraft,b:AtlasDraft)=>{
 const index=(d:AtlasDraft)=>{const i=solarOrder.indexOf(d.slug);return i<0?100:i;};
 return index(a)-index(b)||a.name.localeCompare(b.name,"pl");
};
const objectHref=(d:AtlasDraft)=>"/atlas/"+d.category+"/"+d.slug;
export default async function AtlasView({group}:{group?:Group}) {
 const rows=group?await prisma.atlasEntry.findMany({where:{publishedRevisionId:{not:null}},select:{publishedRevision:{select:{content:true}}},orderBy:{slug:"asc"},take:500}).catch(()=>null):[];
 const cards=rows?.flatMap(row=>{try{const d=parseAtlasDraft(row.publishedRevision?.content);return atlasRegion(d)===group?.slug?[d]:[];}catch{return [];}}).sort(order)??[];
 const path=group?groupPath(group):ATLAS_PATH;
 const absolute=(p:string)=>new URL(p,getSiteUrl()).toString();
 const backdrop=group?images[group.slug]:atlasCover;
 const breadcrumbs=[{name:"Strona główna",url:absolute("/")},{name:"Atlas kosmosu",url:absolute(ATLAS_PATH)},...(group?[{name:group.title,url:absolute(path)}]:[])];
 const categories=Array.from(new Set(cards.map(d=>d.category)));
 return <><Navbar/><JsonLd data={[{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:breadcrumbs.map((item,i)=>({"@type":"ListItem",position:i+1,name:item.name,item:item.url}))},{"@context":"https://schema.org","@type":"ItemList",name:group?.title??"Atlas kosmosu",itemListElement:(group?cards.map(d=>({name:d.name,url:absolute(objectHref(d))})):atlasGroups.map(g=>({name:g.title,url:absolute(groupPath(g))}))).map((d,i)=>({"@type":"ListItem",position:i+1,...d}))}]}/>
 <main className={css.atlas}><div className={css.wrap}>
 <nav className={css.crumbs} aria-label="Ścieżka nawigacji"><Link href="/">Strona główna</Link><span>/</span>{group?<><Link href={ATLAS_PATH}>Atlas kosmosu</Link><span>/</span><span aria-current="page">{group.title}</span></>:<span aria-current="page">Atlas kosmosu</span>}</nav>
 <header className={`${css.hero} ${!group?css.landingHero:""}`}><img className={css.heroImage} src={backdrop.url} alt="" fetchPriority="high" style={{objectPosition:backdrop.position}}/><div className={css.heroText}><h1>{group?.title??"Atlas kosmosu"}</h1><p>{group?.description??"Od Księżyca nad naszymi głowami po odległe galaktyki. Wybierz, od czego chcesz zacząć."}</p></div><div className={css.credit}><a href={backdrop.source} target="_blank" rel="noreferrer">{backdrop.label} · {backdrop.credit}</a>{!group&&<> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · zmodyfikowano</>}</div></header>
 <Link href="/atlas" className={css.search}> Szukaj w katalogu obiektów </Link>
 {group?<><nav className={css.chips} aria-label="Pozostałe działy">{atlasGroups.filter(g=>g.slug!==group.slug).map(g=><Link key={g.slug} href={groupPath(g)}>{g.title}</Link>)}</nav>
 {!rows?<p className={css.empty}>Dział jest chwilowo niedostępny.</p>:!cards.length?<p className={css.empty}>Nie ma jeszcze opublikowanych kart w tym dziale. Nowe obiekty pojawią się tu po publikacji w Atlasie.</p>:categories.map(category=><section key={category} className={css.objectSection}><h2>{ATLAS_CATEGORIES[category]}</h2><div className={css.objects}>{cards.filter(d=>d.category===category).map(d=><Link id={d.slug} key={d.slug} href={objectHref(d)} className={css.objectCard}>{d.image&&<img src={d.image.url} alt="" loading="lazy"/>}<div><small>{ATLAS_CATEGORIES[d.category]}</small><h3>{d.name}</h3><p>{d.summary}</p><span>Poznaj obiekt </span></div></Link>)}</div></section>)}</>:<nav className={css.groups} aria-label="Działy Atlasu">{atlasGroups.map(g=>{const photo=images[g.slug];return <div key={g.slug} className={css.groupFrame}><Link href={groupPath(g)} className={css.group}><img src={photo.url} alt="" style={{objectPosition:photo.position}} loading="lazy"/><div className={css.groupText}><h2>{g.title}</h2><p>{g.description}</p><span>Przejdź do działu </span></div></Link><a className={css.groupCredit} href={photo.source} target="_blank" rel="noreferrer">{photo.credit}</a></div>;})}</nav>}
 </div></main><Footer/></>;
}
