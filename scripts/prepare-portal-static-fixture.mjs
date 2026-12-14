// Run ONLY in a disposable CI checkout, never in the working production branch.
import { readFile,writeFile,readdir,rm,mkdir } from "node:fs/promises";
import { join } from "node:path";
if(process.env.WSS_OFFLINE_FIXTURE!=="1" || process.env.CI!=="true" ||
   process.env.DATABASE_URL || process.env.CLOUDFLARE_API_TOKEN ||
   process.env.SUPABASE_SERVICE_ROLE_KEY) throw Error("offline fixture safety guard");
const article="app/aktualnosci/[slug]/page.tsx",atlas="app/atlas/[category]/[slug]/page.tsx";
function replace(s,old,next){if(s.split(old).length!==2)throw Error("fixture patch mismatch: "+old.slice(0,100));return s.replace(old,next)}
let a=await readFile(article,"utf8");
a=replace(a,'export const dynamic = "force-dynamic";\nconst resolvePublicArticle = cache(resolveArticlePage);',`export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams(){return [{slug:"wss-offline-fixture"}]}
const testArticle: NewsArticle = {
 id:"offline-fixture", slug:"wss-offline-fixture", title:"WSS test artykułu", excerpt:"Syntetyczny opis do testu statycznego HTML.",
 category:"nauka", publishedAt:"2026-01-01T00:00:00.000Z", updatedAt:"2026-01-02T00:00:00.000Z",
 timeLabel:"1.01.2026", image:"/brand/wss-logo.png", contentOrigin:"EDITORIAL",
 authorByline:"Test WSS", tags:[], content:["WSS_OFFLINE_ARTICLE_BODY — treść testowa, nie publikacja naukowa."]
};
const resolvePublicArticle = cache(async (slug:string):Promise<Awaited<ReturnType<typeof resolveArticlePage>>> =>
 slug===testArticle.slug ? {kind:"article",article:testArticle} : {kind:"not-found"});`);
a=replace(a,'() => getRelatedArticlePool()', 'async () => []');
await writeFile(article,a);
let b=await readFile(atlas,"utf8");
b=replace(b,`export const dynamic = "force-dynamic";`,`export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams(){return [{category:"mglawice",slug:"wss-offline-fixture"}]}`);
const start=b.indexOf("const getPublished = cache("),end=b.indexOf("\nexport async function generateMetadata",start);
if(start<0||end<0)throw Error("atlas loader changed");
b=b.slice(0,start)+`const getPublished = cache(async (category:string,slug:string):Promise<typeof ngc595Card | null>=>{
 if(category!=="mglawice"||slug!=="wss-offline-fixture")return null;
 return {...ngc595Card,draft:{...ngc595Card.draft,slug,name:"WSS test Atlasu",summary:"WSS_OFFLINE_ATLAS_BODY — syntetyczna karta testowa.",body:"Rozdział testowy\\n\\nTreść wyłącznie do testu.",aliases:[],image:null,measurements:[],sources:[],catalogueKey:null},revision:{createdAt:"2026-01-02T00:00:00Z",measurements:[]}};
});
`+b.slice(end);
await writeFile(atlas,b);
// Remove other routes only in this throwaway checkout. Keep root layout, CSS,
// favicon and metadata resources; no API, CMS, live pages, or middleware.
for(const e of await readdir("app",{withFileTypes:true})){
 if(e.isDirectory()&&!["aktualnosci","atlas"].includes(e.name))await rm(join("app",e.name),{recursive:true,force:true});
 else if(e.isFile()&&["page.tsx","robots.ts","manifest.ts","sitemap.ts","opengraph-image.tsx"].includes(e.name))await rm(join("app",e.name));
}
for(const p of ["app/aktualnosci/page.tsx","app/atlas/page.tsx","middleware.ts"])await rm(p,{force:true});
// Don't copy the large sky library to the fixture export.
await rm("public",{recursive:true,force:true});
await mkdir("public/brand",{recursive:true});
await writeFile("public/brand/wss-logo.png",Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=","base64"));
let cfg=await readFile("next.config.ts","utf8");
const h=cfg.indexOf("  async headers()"),i=cfg.indexOf("  images:",h);
if(h<0||i<0)throw Error("next config changed");
cfg=cfg.slice(0,h)+cfg.slice(i);
cfg=replace(cfg,"const nextConfig: NextConfig = {","const nextConfig: NextConfig = {\n  output: \"export\",");
await writeFile("next.config.ts",cfg);
console.log("Prepared disposable static export of the original WSS page components");
