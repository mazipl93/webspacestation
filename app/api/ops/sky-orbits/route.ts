import {loadIssElements} from "@/lib/ops/iss-orbit";
import {getCloudflareContext} from "@opennextjs/cloudflare";
export const dynamic="force-dynamic";
type Row={name:string;line1:string;line2:string};
async function recent():Promise<Row[]>{
 const res=await fetch("https://celestrak.org/NORAD/elements/gp.php?GROUP=last-30-days&FORMAT=TLE",{signal:AbortSignal.timeout(6000),next:{revalidate:3600}});
 if(!res.ok)return [];
 const lines=(await res.text()).split(/\r?\n/).map(x=>x.trim());
 const rows:Row[]=[];
 for(let i=0;i<lines.length-2;i++){
   if(!/^STARLINK-\d+$/.test(lines[i])||!lines[i+1].startsWith("1 ")||!lines[i+2].startsWith("2 "))continue;
   rows.push({name:lines[i],line1:lines[i+1],line2:lines[i+2]});
 }
 return rows.sort((a,b)=>b.line1.slice(9,14).localeCompare(a.line1.slice(9,14))).slice(0,24);
}
export async function GET(request:Request){
 const url=new URL(request.url);
 const group=url.searchParams.get("group")==="starlink";
 const key=url.origin+url.pathname+(group?"?group=starlink":"");
 const cache=(globalThis.caches as (CacheStorage & {default?:Cache})|undefined)?.default;
 const hit=await cache?.match(key).catch(()=>undefined);
 if(hit)return hit;
 const rows:Row[]=[];
 try{
   if(group)rows.push(...await recent());
   else{const iss=await loadIssElements();if(iss)rows.push({...iss,name:"ISS"})}
 }catch{}
 const response=Response.json(rows,{headers:{"Access-Control-Allow-Origin":"*","Cache-Control":"public, max-age="+(rows.length?1800:180)}});
 if(cache)try{getCloudflareContext().ctx.waitUntil(cache.put(key,response.clone()).catch(()=>{}))}catch{}
 return response;
}
