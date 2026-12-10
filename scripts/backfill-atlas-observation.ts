import {Prisma} from "@prisma/client";
import {prisma} from "../lib/prisma";
import {parseAtlasDraft} from "../lib/atlas/editorial";
import {effectiveObservation,effectiveCrop} from "../lib/atlas/observation-defaults";
const apply=process.argv.includes("--apply");
const expectedArg=process.argv.find(a=>a.startsWith("--expected="));
const expected=expectedArg?Number(expectedArg.slice(11)):null;
const select={id:true,slug:true,version:true,status:true,updatedAt:true,publishedRevisionId:true,publishedRevision:{select:{number:true,name:true,searchText:true,content:true,measurements:true}}} satisfies Prisma.AtlasEntrySelect;
async function main(){
 const entries=await prisma.atlasEntry.findMany({where:{publishedRevisionId:{not:null}},select,orderBy:{slug:"asc"}});
 const skipped:string[]=[],ready=entries.flatMap(e=>{
  const r=e.publishedRevision;
  if(!r||e.status!=="PUBLISHED"||r.number!==e.version){skipped.push(e.slug);return []}
  const draft=parseAtlasDraft(r.content);
  if(draft.observation!==undefined&&draft.heroCrop!==undefined)return [];
  const content={...draft,observation:effectiveObservation(draft),heroCrop:effectiveCrop(draft)};
  // Preserve all unrecognized legacy fields; only add the two new fields.
  const source=r.content as Record<string,Prisma.JsonValue>;
  return [{entry:e,revision:r,content:{...source,observation:content.observation,heroCrop:content.heroCrop} as Prisma.InputJsonValue,kind:content.observation.kind}];
 });
 console.log(JSON.stringify({mode:apply?"apply":"dry-run",published:entries.length,eligible:ready.length,skipped,types:Object.fromEntries(["fixed","moving","iss","off"].map(kind=>[kind,ready.filter(r=>r.kind===kind).length]))},null,2));
 if(!apply)return;
 if(expected===null||!Number.isSafeInteger(expected)||expected!==ready.length||skipped.length)throw Error("Przerwano: liczba kwalifikujących się kart nie odpowiada sprawdzonemu planowi lub istnieją szkice.");
 // Keep batches deliberately small. The entire batch is atomic; restart dry-run after conflict.
 if(ready.length>100)throw Error("Przerwano: ta wersja migracji dopuszcza najwyżej 100 kart.");
 await prisma.$transaction(async tx=>{
  for(const item of ready){
   const {entry:e,revision:r}=item;
   const measurements=r.measurements.map(({id,revisionId,...m})=>m);
   const rev=await tx.atlasRevision.create({data:{entryId:e.id,number:e.version+1,editorId:"atlas-system-backfill",operation:"PUBLISH",name:r.name,searchText:r.searchText,content:item.content,measurements:{create:measurements}}});
   const changed=await tx.atlasEntry.updateMany({where:{id:e.id,version:e.version,status:"PUBLISHED",publishedRevisionId:e.publishedRevisionId},data:{version:e.version+1,publishedRevisionId:rev.id,updatedAt:e.updatedAt}});
   if(changed.count!==1)throw Error("Konflikt wersji: "+e.slug);
  }
 },{timeout:60000,maxWait:10000});
 console.log("Zapisano nowe rewizje: "+ready.length+". Po zatwierdzeniu wdrożenia odśwież tagi Atlasu.");
}
main().catch(e=>{console.error(e instanceof Error?e.message:"Błąd migracji");process.exitCode=1}).finally(()=>prisma.$disconnect());
