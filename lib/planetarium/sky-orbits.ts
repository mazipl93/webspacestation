// Only JS propagation. The package barrel also imports Node and threaded WASM.
import {twoline2satrec} from "../../node_modules/satellite.js/dist/io.js";
import {propagate,gstime} from "../../node_modules/satellite.js/dist/propagation.js";
import {eciToEcf,ecfToLookAngles} from "../../node_modules/satellite.js/dist/transforms.js";
import type {SkyPosition,SkyObject} from "@/lib/astronomy/sky-types";
import {publicRequest,allowed} from "./sky-network";

export function parseRows(rows:unknown,star:boolean){
 if(!Array.isArray(rows))return [];
 return rows.slice(0,star?24:1).flatMap(r=>{
  try{
   if(!r||!(star?/^STARLINK-\d+$/.test(r.name):r.name==="ISS")||!/^1 \d{5}/.test(r.line1)||!/^2 \d{5}/.test(r.line2)||r.line1.length!==69||r.line2.length!==69)return [];
   const num=r.line1.slice(2,7);
   if(num!==r.line2.slice(2,7)||star===(num==="25544"))return [];
   for(const line of [r.line1,r.line2]){
    const sum=Array.from(line.slice(0,68) as string).reduce((a,c)=>a+(c==="-"?1:Number(c)||0),0);
    if(sum%10!==Number(line[68]))return [];
   }
   const sat=twoline2satrec(r.line1,r.line2);
   if(sat.error||!Number.isFinite(sat.jdsatepoch))return [];
   return [{sat,name:String(r.name),id:star?"sat-"+num:"iss",epoch:(sat.jdsatepoch-2440587.5)*86400000,ttl:(star?1:3)*86400000}];
  }catch{return []}
 });
}
export type Orbits=ReturnType<typeof parseRows>;
export async function loadOrbits(star:boolean,force=false):Promise<Orbits>{
 const key="wss-orbits-"+star;
 let old;
 try{old=JSON.parse(localStorage.getItem(key)??"null")}catch{}
 const cached=parseRows(old?.rows,star);
 if(!force&&cached.length&&Date.now()-old.checked>=0&&Date.now()-old.checked<1800000)return cached;
 try{
  if(!await allowed())return cached;
  const r=await publicRequest("/api/ops/sky-orbits"+(star?"?group=starlink":""),AbortSignal.timeout(12000));
  if(!r.ok)return cached;
  const rows=await r.json(),parsed=parseRows(rows,star);
  if(parsed.length){
   try{localStorage.setItem(key,JSON.stringify({rows,checked:Date.now()}))}catch{}
   return parsed;
  }
 }catch{}
 return cached;
}
export function orbitObjects(rows:Orbits,time:number,loc:SkyPosition,now=Date.now()):SkyObject[]{
 const date=new Date(time),rad=Math.PI/180,objects:SkyObject[]=[];
 const observer={latitude:loc.lat*rad,longitude:loc.lon*rad,height:0};
 for(const row of rows){
  if(Math.abs(time-row.epoch)>row.ttl||Math.abs(now-row.epoch)>row.ttl)continue;
  try{
   const state=propagate(row.sat,date);
   if(!state?.position)continue;
   const look=ecfToLookAngles(observer,eciToEcf(state.position,gstime(date)));
   if(!Number.isFinite(look.azimuth+look.elevation))continue;
   objects.push({id:row.id,name:row.name,aliases:row.id==="iss"?"Międzynarodowa Stacja Kosmiczna 25544":row.sat.satnum,kind:"solar",alt:look.elevation/rad,az:look.azimuth/rad,equipment:"eye",noteEn:"Distance "+Math.round(look.rangeSat)+" km · orbital epoch "+new Date(row.epoch).toISOString(),note:"Odległość "+Math.round(look.rangeSat)+" km · epoka orbity "+new Date(row.epoch).toLocaleString("pl-PL")});
  }catch{}
 }
 return objects;
}
