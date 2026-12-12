import {loadIssElements} from "@/lib/ops/iss-orbit";
import {getCloudflareContext} from "@opennextjs/cloudflare";
import backup from "@/data/planetarium/orbit-fallback.json";
import {issElementsEpoch} from "@/lib/ops/iss-elements";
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
// Only keep recent data, including the last known snapshot for upstream outages.
function valid(rows:Row[],star:boolean){
 return rows.filter(r=>{
  if(!r||!(star?/^STARLINK-\d+$/.test(r.name):r.name==="ISS")||r.line1?.length!==69||r.line2?.length!==69)return false;
  const n=r.line1.slice(2,7);
  if(n!==r.line2.slice(2,7)||star===(n==="25544"))return false;
  for(const line of [r.line1,r.line2]){
   if([...line.slice(0,68)].reduce((a,c)=>a+(c==="-"?1:Number(c)||0),0)%10!==Number(line[68]))return false;
  }
  return Math.abs(Date.now()-issElementsEpoch(r))<(star?1:3)*86400000;
 });
}
async function alternate(star:boolean):Promise<Row[]>{
 const url=star?"https://tle.ivanstanojevic.me/api/tle/?search=STARLINK&page_size=24":"https://db.satnogs.org/api/tle/?norad_cat_id=25544";
 const r=await fetch(url,{signal:AbortSignal.timeout(4200),cache:"no-store"});
 if(!r.ok)return [];
 const data=await r.json();
 if(star)return data.member.map((x:Row)=>({name:x.name.split(" ")[0],line1:x.line1,line2:x.line2}));
 return [{name:"ISS",line1:data[0].tle1,line2:data[0].tle2}];
}
export async function GET(request:Request){
 const url=new URL(request.url);
 const group=url.searchParams.get("group")==="starlink";
 const key=url.origin+url.pathname+(group?"?group=starlink":"");
 const cache=(globalThis.caches as (CacheStorage & {default?:Cache})|undefined)?.default;
 const hit=await cache?.match(key).catch(()=>undefined);
 if(hit)return hit;
 const primary=async()=>{
  if(group)return recent();
  const iss=await loadIssElements();
  return iss?[{...iss,name:"ISS"}]:[];
 };
 const [main,other]=await Promise.all([primary(),alternate(group)].map(p=>p.then(rows=>valid(rows,group)).catch(()=>[])));
 const rows=(main.length?main:other.length?other:valid(backup,group)).slice(0,group?24:1);
 const response=Response.json(rows,{headers:{"Access-Control-Allow-Origin":"*","Cache-Control":"public, max-age="+(rows.length?1800:180)}});
 if(cache)try{getCloudflareContext().ctx.waitUntil(cache.put(key,response.clone()).catch(()=>{}))}catch{}
 return response;
}
