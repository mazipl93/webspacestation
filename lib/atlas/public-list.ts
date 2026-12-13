import "server-only";
import {Prisma} from "@prisma/client";
import {unstable_cache} from "next/cache";
import { publicData, workerContext } from "@/lib/cache/public-data";
import {prisma} from "@/lib/prisma";
import {ATLAS_CATEGORIES,type AtlasCategory,type AtlasRegion} from "./editorial";
import {ATLAS_LIST_TAG} from "@/lib/cache/tags";
export const ATLAS_PAGE_SIZE=24;
export function atlasPageNumber(value:unknown){return typeof value==="string"&&/^\d{1,5}$/.test(value)?Math.min(10000,Math.max(1,Number(value))):1}
export type AtlasListCard={slug:string;category:AtlasCategory;name:string;summary:string;image:{url:string}|null};
type Row={slug:string;category:string;name:string|null;summary:string|null;imageUrl:string|null};
function card(row:Row):AtlasListCard|null{
 if(!Object.hasOwn(ATLAS_CATEGORIES,row.category)||!row.name)return null;
 let image:AtlasListCard["image"]=null;
 if(row.imageUrl){try{const u=new URL(row.imageUrl);if(u.protocol==="https:"&&!u.username&&!u.password)image={url:u.href}}catch{}}
 return {slug:row.slug,category:row.category as AtlasCategory,name:row.name,summary:row.summary??"",image}
}
const fields=Prisma.sql`e.slug,e.category,r.content->>'name' AS name,r.content->>'summary' AS summary,r.content->'image'->>'url' AS "imageUrl"`;
const region=Prisma.sql`CASE
 WHEN r.content->>'region' IN ('bliski-kosmos','uklad-sloneczny','droga-mleczna','gleboki-kosmos') THEN r.content->>'region'
 WHEN e.slug IN ('ziemia','ksiezyc','iss','earth','moon') OR r.content->>'catalogueKey' IN ('naif 399','naif 301') OR e.category='obiekty-sztuczne' THEN 'bliski-kosmos'
 WHEN e.category IN ('planety','ksiezyce','male-ciala') OR e.slug='slonce' OR r.content->>'catalogueKey'='naif 10' THEN 'uklad-sloneczny'
 WHEN e.slug IN ('sagittarius-a','sgr-a','sagittarius-a-star') OR e.category IN ('gwiazdy','egzoplanety','mglawice') THEN 'droga-mleczna'
 WHEN e.category='galaktyki' THEN CASE WHEN e.slug='droga-mleczna' THEN 'droga-mleczna' ELSE 'gleboki-kosmos' END
 ELSE NULL END`;
const solarOrder=["slonce","merkury","wenus","mars","jowisz","saturn","uran","neptun","pluton","io","europa","ganimedes","kallisto","tytan","enceladus"];
const order=Prisma.sql`CASE ${Prisma.join(solarOrder.map((slug,i)=>Prisma.sql`WHEN e.slug=${slug} THEN ${i}`)," ")} ELSE 100 END`;
function pageResult(rows:Row[],page:number){return {cards:rows.slice(0,ATLAS_PAGE_SIZE).flatMap(r=>{const c=card(r);return c?[c]:[]}),hasNext:page<10000&&rows.length>ATLAS_PAGE_SIZE}}
async function readGroup(group:AtlasRegion,page:number){
 const rows=await prisma.$queryRaw<Row[]>(Prisma.sql`SELECT ${fields} FROM atlas_entries e JOIN atlas_revisions r ON r.id=e."publishedRevisionId" WHERE (${region})=${group} ORDER BY ${order},r.content->>'name',e.slug LIMIT ${ATLAS_PAGE_SIZE+1} OFFSET ${(page-1)*ATLAS_PAGE_SIZE}`);
 return pageResult(rows,page);
}
export function listAtlasGroup(group:AtlasRegion,page:number){
 if(workerContext()?.ctx)return page<=10?publicData(["atlas-group-v2",group,String(page)],300,()=>readGroup(group,page)):readGroup(group,page);
 return page<=10?unstable_cache(()=>readGroup(group,page),["atlas-group-v1",group,String(page)],{tags:[ATLAS_LIST_TAG],revalidate:300})():readGroup(group,page);
}
async function readCatalogue(category:string,terms:string[],page:number){
 const filters:Prisma.Sql[]=[];
 if(category)filters.push(Prisma.sql`e.category=${category}`);
 for(const term of terms)filters.push(Prisma.sql`r."searchText" LIKE ${"%"+term+"%"}`);
 const where=filters.length?Prisma.sql`WHERE ${Prisma.join(filters," AND ")}`:Prisma.empty;
 const rows=await prisma.$queryRaw<Row[]>(Prisma.sql`SELECT ${fields} FROM atlas_entries e JOIN atlas_revisions r ON r.id=e."publishedRevisionId" ${where} ORDER BY e.category,e.slug LIMIT ${ATLAS_PAGE_SIZE+1} OFFSET ${(page-1)*ATLAS_PAGE_SIZE}`);
 return pageResult(rows,page);
}
export function listAtlasCatalogue(category:string,terms:string[],page:number){
 if(workerContext()?.ctx)return !terms.length&&page<=10?publicData(["atlas-list-v2",category,String(page)],300,()=>readCatalogue(category,terms,page)):readCatalogue(category,terms,page);
 return !terms.length&&page<=10?unstable_cache(()=>readCatalogue(category,terms,page),["atlas-catalogue-v1",category,String(page)],{tags:[ATLAS_LIST_TAG],revalidate:300})():readCatalogue(category,terms,page);
}
