import "server-only";
import {unstable_cache} from "next/cache";
import { publicData, workerContext } from "@/lib/cache/public-data";
import {prisma} from "@/lib/prisma";
import {atlasEntryTag} from "@/lib/cache/tags";
import {parseAtlasDraft} from "./editorial";
import {effectiveObservation} from "./observation-defaults";
const validSlug=(slug:string)=>slug.length<=120&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
class MissingAtlasEntry extends Error{}
async function readPublished(slug:string){
 const entry=await prisma.atlasEntry.findUnique({where:{slug},select:{category:true,publishedRevision:{select:{content:true,createdAt:true,measurements:true}}}});
 if(!entry?.publishedRevision)throw new MissingAtlasEntry();
 const {content,createdAt,measurements}=entry.publishedRevision;
 const draft=parseAtlasDraft(content);
 return {category:entry.category,draft,revision:{createdAt:createdAt.toISOString(),measurements}};
}
export async function publishedAtlasEntry(slug:string){
 if(!validSlug(slug))return null;
 try{
  if(workerContext()?.ctx)return await publicData(["atlas-card-v2",slug],300,()=>readPublished(slug));
  return await unstable_cache(()=>readPublished(slug),["atlas-published-card-v1",slug],{tags:[atlasEntryTag(slug)],revalidate:300})();
 }catch(error){if(error instanceof MissingAtlasEntry)return null;throw error;}
}
async function readObservation(slug:string){
 const row=await prisma.atlasEntry.findUnique({where:{slug},select:{publishedRevision:{select:{content:true}}}});
 if(!row?.publishedRevision)throw new MissingAtlasEntry();
 return effectiveObservation(parseAtlasDraft(row.publishedRevision.content));
}
export async function cachedPublishedObservation(slug:string){
 if(!validSlug(slug))return null;
 try{if(workerContext()?.ctx)return await publicData(["atlas-observation-v2",slug],300,()=>readObservation(slug));
 return await unstable_cache(()=>readObservation(slug),["atlas-observation-v1",slug],{tags:[atlasEntryTag(slug)],revalidate:300})()}
 catch(error){if(error instanceof MissingAtlasEntry)return null;throw error;}
}
