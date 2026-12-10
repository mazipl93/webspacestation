import {prisma} from "@/lib/prisma";
import {getSiteUrl} from "@/lib/site-url";
import {renderUrlsetXml,sitemapXmlResponse} from "@/lib/seo/sitemap-builders";
export const dynamic="force-dynamic";
export async function GET(){
 try{
  // Metadata only; no full revision content, no drafts. Fail rather than silently omit URLs.
  const entries=await prisma.atlasEntry.findMany({where:{publishedRevisionId:{not:null}},orderBy:{slug:"asc"},take:50001,select:{slug:true,category:true,publishedRevision:{select:{createdAt:true}}}});
  if(entries.length>50000)throw Error("Atlas sitemap requires sharding above 50,000 entries.");
  const base=getSiteUrl().replace(/\/$/,"");
  return sitemapXmlResponse(renderUrlsetXml(entries.flatMap(e=>e.publishedRevision?[{url:base+"/atlas/"+encodeURIComponent(e.category)+"/"+encodeURIComponent(e.slug),lastModified:e.publishedRevision.createdAt}]:[])));
 }catch(error){console.error("[atlas sitemap]",error);return new Response("Sitemap temporarily unavailable",{status:503,headers:{"Cache-Control":"no-store","Retry-After":"300"}})}
}
