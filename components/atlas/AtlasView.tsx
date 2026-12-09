import Link from "next/link";
import { ArrowDown, ArrowRight, BookOpen, Satellite, Orbit, Sparkles, Telescope } from "lucide-react";
import { atlasGroups, ATLAS_PATH } from "@/lib/atlas/catalog";
import { getArticlesByTagPage, resolveArticlePage } from "@/lib/articles";
import type { NewsArticle } from "@/types";
import CoverImage from "@/components/article/CoverImage";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import JsonLd from "@/components/seo/JsonLd";
import { getSiteUrl } from "@/lib/site-url";
import css from "./AtlasView.module.css";

const icons = [Satellite, Orbit, Sparkles, Telescope];
type Group = (typeof atlasGroups)[number];
const groupPath = (group: Group) => `${ATLAS_PATH}/${group.slug}`;

export default async function AtlasView({group}: {group?: Group}) {
  const slugs = new Set(["galaktyka-sombrero-decam-nowe-zdjecie-2026"]);
  for (const object of group?.objects ?? []) if (object.articleSlug) slugs.add(object.articleSlug);
  const loaded = await Promise.allSettled([...slugs].map(async slug => {
    const result = await resolveArticlePage(slug);
    const resolved = result.kind === "redirect" ? await resolveArticlePage(result.targetSlug) : result;
    return resolved.kind === "article" ? [slug,resolved.article] as const : null;
  }));
  const bySlug = new Map<string, NewsArticle>();
  for (const result of loaded) {
    if (result.status === "fulfilled" && result.value) bySlug.set(...result.value);
    else if (result.status === "rejected") console.error("[atlas] Nie udało się odczytać artykułu",result.reason);
  }
  const offlinePreview = process.env.VERCEL_ENV === "preview" && !process.env.DATABASE_URL;
  const relatedByObject = new Map<string, NewsArticle[]>(offlinePreview ? [] : await Promise.all(
    (group?.objects ?? []).map(async (object):Promise<[string, NewsArticle[]]> => [
      object.id, (await getArticlesByTagPage(object.name, 1, 3)).items,
    ]),
  ));
  const backdrop = bySlug.get("galaktyka-sombrero-decam-nowe-zdjecie-2026");
  const path = group ? groupPath(group) : ATLAS_PATH;
  const absolute = (part:string)=>new URL(part,getSiteUrl()).toString();
  const breadcrumbs = [
    {name:"Strona główna",url:absolute("/")},
    {name:"Atlas kosmosu",url:absolute(ATLAS_PATH)},
    ...(group ? [{name:group.title,url:absolute(path)}] : []),
  ];
  return <>
    <Navbar/>
    <JsonLd data={[
      {"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:breadcrumbs.map((item,i)=>({"@type":"ListItem",position:i+1,name:item.name,item:item.url}))},
      {"@context":"https://schema.org","@type":"ItemList",name:group?.title ?? "Atlas kosmosu",itemListElement:(group ? group.objects.map(object=>({name:object.name,url:absolute(path)+"#"+object.id})) : atlasGroups.map(item=>({name:item.title,url:absolute(groupPath(item))}))).map((item,i)=>({"@type":"ListItem",position:i+1,...item}))},
    ]}/>
    <main className={css.atlas}>
      <div className={css.wrap}>
        <nav className={css.crumbs} aria-label="Ścieżka nawigacji"><Link href="/">Strona główna</Link><span aria-hidden="true">/</span>{group ? <><Link href={ATLAS_PATH}>Atlas kosmosu</Link><span aria-hidden="true">/</span><span aria-current="page">{group.title}</span></> : <span aria-current="page">Atlas kosmosu</span>}</nav>
        <header className={css.hero}>
          {backdrop?.image && <CoverImage src={backdrop.image} alt="" fill priority sizes="100vw" className={css.heroImage} fallbackCategory={backdrop.category}/>}
          <div className={css.heroText}>
            <h1>{group?.title ?? "Atlas kosmosu"}</h1>
            <p>{group?.description ?? "Od Księżyca nad naszymi głowami po galaktyki, których światło leciało do nas miliardy lat. Wybierz, od czego chcesz zacząć."}</p>
          </div>
          {backdrop?.image && <small className={css.credit}>M104 · NSF NOIRLab / DECam / CTIO</small>}
        </header>
        {!group && <Link href="/atlas" className="my-4 inline-flex rounded-md border border-white/25 px-4 py-2 hover:underline">Szukaj w katalogu obiektów</Link>}
        {group ? <>
          <nav className={css.chips} aria-label="Obiekty w tym dziale">{group.objects.map(object=><a href={"#"+object.id} key={object.id}>{object.name} <ArrowDown size={14} aria-hidden="true"/></a>)}</nav>
          <div className={css.objects}>{group.objects.map(object=>{
            const article = object.articleSlug ? bySlug.get(object.articleSlug) : undefined;
            const related = (relatedByObject.get(object.id) ?? []).filter(item=>item.slug!==article?.slug);
            return <article id={object.id} className={css.object} key={object.id}>
              {article?.image && <div className={css.picture}><CoverImage src={article.image} alt="" fill sizes="(max-width: 720px) 100vw, 35vw" fallbackCategory={article.category}/></div>}
              <div className={css.objectBody}><small>{object.kind}</small><h2>{object.name}</h2><p>{object.description}</p>
                <div className={css.links}>
                  {article && <Link href={`/aktualnosci/${article.slug}`}><BookOpen size={16} aria-hidden="true"/> {article.title}</Link>}
                  {related.map(item=><Link key={item.slug} href={`/aktualnosci/${item.slug}`}><BookOpen size={16} aria-hidden="true"/> {item.title}</Link>)}
                  {object.source && <a href={object.source}>Źródło NASA <ArrowRight size={14} aria-hidden="true"/></a>}
                </div>
              </div>
            </article>;
          })}</div>
          <nav className={css.chips} aria-label="Pozostałe działy Atlasu">{atlasGroups.filter(item=>item.slug!==group.slug).map(item=><Link key={item.slug} href={groupPath(item)}>{item.title}<ArrowRight size={14} aria-hidden="true"/></Link>)}</nav>
        </> : <nav className={css.groups} aria-label="Działy Atlasu">{atlasGroups.map((item,i)=>{
          const Icon = icons[i];
          return <Link key={item.slug} href={groupPath(item)} className={css.group}>
            <Icon size={28} aria-hidden="true"/><h2>{item.title}</h2><p>{item.description}</p><span>Przejdź do działu <ArrowRight size={17} aria-hidden="true"/></span>
          </Link>;
        })}</nav>}
      </div>
    </main>
    <Footer/>
  </>;
}
