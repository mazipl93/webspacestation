import "server-only";
import {prisma} from "@/lib/prisma";
import {parseAtlasDraft} from "./editorial";
import {effectiveObservation} from "./observation-defaults";
export async function publishedObservation(slug:string){
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>120)return null;
 const row=await prisma.atlasEntry.findUnique({where:{slug},select:{publishedRevision:{select:{content:true}}}});
 if(!row?.publishedRevision)return null;
 return effectiveObservation(parseAtlasDraft(row.publishedRevision.content));
}
