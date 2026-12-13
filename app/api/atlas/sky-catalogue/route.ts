import {ngc595} from "@/lib/atlas/ngc595";
import additions from "@/data/planetarium/sky-additions.json";
import {readSkyCatalogue} from "@/lib/astronomy/catalogue-server";
import {getCloudflareContext} from "@opennextjs/cloudflare";
import fields from "@/data/planetarium/optical-fields.json";
import hashes from "@/data/planetarium/plate-hashes.json";
export const dynamic="force-dynamic";
async function digest(body:string){
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(body));
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function GET(req:Request){
 const headers=new Headers({"Access-Control-Allow-Origin":"*","Cache-Control":"public, max-age=60, s-maxage=300","Content-Type":"application/json"});
 const url=new URL(req.url),v=url.searchParams.get("v"),extended=v==="23",modern=v==="21"||extended;
 const page=modern?Number(url.searchParams.get("page")??0):0;
 if(!Number.isInteger(page)||page<0||page>=50)return new Response(null,{status:400});
 const base=url.origin+url.pathname+(modern?"?v="+v+"&page="+page:"");
 const versionKey=base+(modern?"&":"?")+"version=1",versionOnly=url.searchParams.has("version");
 const edge=(globalThis.caches as (CacheStorage & {default?:Cache})|undefined)?.default;
 try{
  const hit=await edge?.match(versionOnly?versionKey:base).catch(()=>undefined);
  if(hit)return hit;
  const catalogue=await readSkyCatalogue(page,modern);
  const plates=page?[]:fields.map(f=>({...f,sha256:(hashes as Record<string,string>)[f.id],calibration:"avm",tiled:false}));
  const fixed=extended&&!page&&!catalogue.limited&&!catalogue.fixed.some(o=>/^ngc-?595$/.test(o.slug))?[...catalogue.fixed,ngc595]:catalogue.fixed;
  const body=JSON.stringify({...catalogue,fixed,...(extended&&!page?{additions}:{}),plates:{schema:1,revision:await digest(JSON.stringify(plates)),fields:plates}});
  const version=Response.json({version:await digest(body),...(extended?{bytes:new TextEncoder().encode(body).length,photos:additions.length}:{})},{headers});
  const full=new Response(body,{headers});
  if(edge)try{getCloudflareContext().ctx.waitUntil(Promise.all([edge.put(base,full.clone()),edge.put(versionKey,version.clone())]).catch(()=>{}))}catch{}
  return versionOnly?version:full;
 }catch{return Response.json({error:"Atlas unavailable"},{status:503,headers:{"Cache-Control":"no-store","Access-Control-Allow-Origin":"*"}})}
}
