import "server-only";
import {Prisma} from "@prisma/client";
import {unstable_cache} from "next/cache";
import {prisma} from "@/lib/prisma";
import {ATLAS_CATEGORIES} from "@/lib/atlas/editorial";
import {parseObservation} from "@/lib/atlas/observation-config";
import {effectiveObservation} from "@/lib/atlas/observation-defaults";
import {INITIAL_PROFILES} from "./observing-profile";
import type {SkyCatalogue,FixedSkyObject} from "./sky-types";
// Include only published Atlas revisions; preserve v21/v23 pagination and photos.
const solarSlugs=["ksiezyc","merkury","wenus","mars","jowisz","saturn","uran","neptun","iss","slonce","io","europa","ganimedes","kallisto"];
const initialSlugs=Object.keys(INITIAL_PROFILES);
const LIMIT=240;
type Row={slug:string;category:string;name:string|null;observation:unknown};
async function read(page=0,modern=false):Promise<SkyCatalogue & {stamp?:string}>{
 const rows=await prisma.$queryRaw<Row[]>(Prisma.sql`SELECT e.slug,e.category,r.content->>'name' AS name,r.content->'observation' AS observation
 FROM atlas_entries e JOIN atlas_revisions r ON r.id=e."publishedRevisionId"
 WHERE e.slug IN (${Prisma.join([...solarSlugs,...initialSlugs])}) OR (r.content->'observation'->>'kind'='fixed')
 ORDER BY CASE WHEN e.slug IN (${Prisma.join(solarSlugs)}) THEN 0 WHEN e.slug IN (${Prisma.join(initialSlugs)}) THEN 1 ELSE 2 END,e.slug LIMIT ${LIMIT+1} OFFSET ${page*LIMIT}`);
 const fixed:FixedSkyObject[]=[],solarLinks:Record<string,string>={};
 for(const row of rows.slice(0,LIMIT)){
  if(!row.name||!Object.hasOwn(ATLAS_CATEGORIES,row.category)||!/^[-a-z0-9]+$/.test(row.slug))continue;
  const href="/atlas/"+row.category+"/"+row.slug;
  if(solarSlugs.includes(row.slug)){solarLinks[row.slug]=href;continue}
  try{
   const observation=effectiveObservation({slug:row.slug,observation:parseObservation(row.observation??undefined)});
   if(observation.kind!=="fixed")continue;
   const profile=observation.observing??INITIAL_PROFILES[row.slug];
   if(profile?.equipment==="off")continue;
   fixed.push({...(modern&&observation.plate?{plate:observation.plate}:{}),slug:row.slug,name:row.name,category:row.category,href,ra:observation.ra,dec:observation.dec,constellation:observation.constellation,equipment:profile?.equipment??"telescope",note:profile?.note??"",source:profile?.source??observation.source});
  }catch{ /* invalid legacy configuration must not break the planner */ }
 }
 const limited=rows.length>LIMIT;
 if(modern&&limited&&page===0){
  const [stamp]=await prisma.$queryRaw<{rev:string}[]>(Prisma.sql`SELECT md5(string_agg("publishedRevisionId"::text,',' ORDER BY slug)) AS rev FROM atlas_entries WHERE "publishedRevisionId" IS NOT NULL`);
  return {fixed,solarLinks,limited,stamp:stamp.rev};
 }
 return {fixed,solarLinks,limited};
}
// Direct read for the Worker API, which already owns a bounded public edge cache.
export const readSkyCatalogue=read;
export const getSkyCatalogue=unstable_cache(read,["wss-sky-catalogue-v21"],{revalidate:300,tags:["atlas-list","atlas-home"]});
