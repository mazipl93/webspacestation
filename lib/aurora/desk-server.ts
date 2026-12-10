import "server-only";
import {unstable_cache} from "next/cache";
import {reading,type Reading,type AuroraDeskData} from "./desk-types";
type Row=Record<string,unknown>;
const base="https://services.swpc.noaa.gov";
async function rows(path:string):Promise<Row[]>{
 try{const r=await fetch(base+path,{next:{revalidate:120},signal:AbortSignal.timeout(10000)});if(!r.ok)return [];const v:unknown=await r.json();return Array.isArray(v)?v.filter(x=>x&&typeof x==="object"&&!Array.isArray(x)) as Row[]:[]}catch{return []}
}
function series(raw:Row[],key:string,min:number,max:number,active=false):Reading[]{
 return raw.flatMap(r=>{if(active&&r.active!==true)return [];const v=reading(r[key],r.time_tag,min,max);return v?[v]:[]}).sort((a,b)=>a.time.localeCompare(b.time));
}
async function load():Promise<AuroraDeskData>{
 const [kp,history,forecast,mag,wind]=await Promise.all([rows("/json/planetary_k_index_1m.json"),rows("/products/noaa-planetary-k-index.json"),rows("/products/noaa-planetary-k-index-forecast.json"),rows("/json/rtsw/rtsw_mag_1m.json"),rows("/json/rtsw/rtsw_wind_1m.json")]);
 const current=series(kp,"estimated_kp",0,9),past=series(history,"Kp",0,9);
 const result={kp:current.at(-1)??past.at(-1)??null,bz:series(mag,"bz_gsm",-200,200,true).at(-1)??null,speed:series(wind,"proton_speed",1,3000,true).at(-1)??null,density:series(wind,"proton_density",0,1000,true).at(-1)??null,bt:series(mag,"bt",0,200,true).at(-1)??null,forecast:series(forecast.filter(r=>r.observed==="predicted"||r.observed==="forecast"),"kp",0,9).filter(r=>Date.parse(r.time)>=Date.now()-3*3600000).slice(0,24),history:past.slice(-24),updatedAt:new Date().toISOString()};
 if(!result.kp&&!result.bz&&!result.speed&&!result.forecast.length)throw Error("NOAA unavailable");
 return result;
}
export const getAuroraDesk=unstable_cache(load,["aurora-desk-v1"],{revalidate:120});
