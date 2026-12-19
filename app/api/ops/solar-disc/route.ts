import {getCloudflareContext} from "@opennextjs/cloudflare";

// SDO/HMI intensitygrams, north up. All sources use a 1024 px full-disk image.
const sources=[
 ["SOHO","https://soho.nascom.nasa.gov/data/realtime/hmi_igr/1024/latest.jpg"],
 ["SDO","https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_HMIIF.jpg"],
 ["SpaceWeatherLive","https://www.spaceweatherlive.com/images/SDO/SDO_HMIIF_1024.jpg"]
] as const;
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Expose-Headers":"Last-Modified, X-HMI-Source","Cross-Origin-Resource-Policy":"cross-origin"};
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const key=new URL("/api/ops/solar-disc",request.url).href;
 const cache=(globalThis.caches as (CacheStorage & {default?:Cache})|undefined)?.default;
 const hit=await cache?.match(key).catch(()=>undefined);
 if(hit)return hit;
 const status:string[]=[];
 for(const [name,url] of sources){
  try{
   const r=await fetch(url,{headers:{Accept:"image/jpeg","User-Agent":"WebSpaceStation/1.0 (+https://webspacestation.pl/obserwatorium)"},signal:AbortSignal.timeout(5500),cache:"no-store"});
   const modified=Date.parse(r.headers.get("last-modified")??"");
   const age=Date.now()-modified;
   if(!r.ok||!Number.isFinite(age)||age < -300000||age>21600000||!r.headers.get("content-type")?.startsWith("image/jpeg")||Number(r.headers.get("content-length"))>1500000){
    status.push(name+"-"+(!r.ok?r.status:!Number.isFinite(age)?"undated":age<0||age>21600000?"stale":"format"));
    await r.body?.cancel();continue;
   }
   const file=await r.arrayBuffer(),bytes=new Uint8Array(file);
   if(bytes.length<60000||bytes.length>1500000||bytes[0]!==255||bytes[1]!==216){status.push(name+"-invalid");continue}
   const response=new Response(file,{headers:{...cors,"Content-Type":"image/jpeg","Cache-Control":"public, max-age=900, s-maxage=900","Last-Modified":new Date(modified).toUTCString(),"X-HMI-Source":name}});
   if(cache)try{getCloudflareContext().ctx.waitUntil(cache.put(key,response.clone()).catch(()=>{}))}catch{}
   return response;
  }catch{status.push(name+"-unavailable")}
 }
 return new Response(null,{status:503,headers:{...cors,"X-HMI-Source":status.join(","),"Cache-Control":"no-store"}});
}
