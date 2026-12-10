import {utcTime,type Reading} from "./desk-types";
type Row=Record<string,unknown>;
export type Flare={time:string;classType:string;region:string|null};
export type Region={id:string;date:string;magClass:string|null;spots:number|null;area:number|null;location:string|null};
export type Alert={id:string;time:string;message:string};
export type SolarActivity={xray:Reading[]|null;flares:Flare[]|null;regions:Region[]|null;alerts:Alert[]|null;updatedAt:string};
const str=(v:unknown)=>typeof v==="string"?v.trim():"";
const num=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)?v:null;
const nonnegative=(v:unknown)=>{const n=num(v);return n!==null&&n>=0?n:null};
const id=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)?String(v):str(v);
function rows(v:unknown):Row[]|null{return Array.isArray(v)?v.filter(x=>x&&typeof x==="object"&&!Array.isArray(x)) as Row[]:null}
function valid<T>(input:unknown,parse:(r:Row)=>T|null):T[]|null{
 const rr=rows(input);if(rr===null)return null;
 const parsed=rr.flatMap(r=>{const x=parse(r);return x===null?[]:[x]});
 return Array.isArray(input)&&input.length>0&&parsed.length===0?null:parsed;
}
export function parseXray(input:unknown):Reading[]|null{
 const data=valid(input,r=>{
  // Only the GOES long channel defines the conventional flare intensity scale.
  if(!/^0\.1\s*[-–]\s*0\.8\s*nm$/i.test(str(r.energy)))return null;
  const time=utcTime(r.time_tag),value=num(r.flux);return time&&value!==null&&value>0?{time,value}:null;
 });
 if(!data)return null;
 return [...new Map(data.map(r=>[r.time,r])).values()].sort((a,b)=>a.time.localeCompare(b.time)).slice(-360);
}
export function fluxClass(flux:number):string{
 if(!Number.isFinite(flux)||flux<=0)return "—";
 const [letter,base]=flux>=1e-4?["X",1e-4] as const:flux>=1e-5?["M",1e-5] as const:flux>=1e-6?["C",1e-6] as const:flux>=1e-7?["B",1e-7] as const:["A",1e-8] as const;
 return letter+(flux/base).toFixed(1);
}
export function parseFlares(input:unknown):Flare[]|null{
 const data=valid(input,r=>{const time=utcTime(r.max_time),classType=str(r.max_class)||str(r.class_type);return time&&/^[ABCMX]\d+(?:\.\d+)?$/i.test(classType)?{time,classType:classType.toUpperCase(),region:id(r.active_region_num)||null}:null});
 return data?[...new Map(data.map(f=>[f.time+":"+f.classType,f])).values()].sort((a,b)=>b.time.localeCompare(a.time)).slice(0,12):null;
}
export function parseRegions(input:unknown):Region[]|null{
 const data=valid(input,r=>{
  const region=id(r.region),date=(str(r.observed_date)||str(r.last_date)).slice(0,10);
  if(!/^\d+$/.test(region)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!utcTime(date+"T00:00:00"))return null;
  return {id:region,date,magClass:str(r.mag_class)||null,spots:nonnegative(r.number_spots??r.num_spots),area:nonnegative(r.area),location:str(r.location)||null};
 });
 if(!data)return null;
 const latest=data.reduce((a,r)=>r.date>a?r.date:a,"");
 return [...new Map(data.filter(r=>r.date===latest).map(r=>[r.id,r])).values()].sort((a,b)=>Number(a.id)-Number(b.id)).slice(0,60);
}
export function parseAlerts(input:unknown):Alert[]|null{
 const data=valid(input,r=>{const time=utcTime(r.issue_datetime),product=str(r.product_id),message=str(r.message);return time&&product&&message?{id:product,time,message:message.slice(0,8000)}:null});
 return data?.sort((a,b)=>b.time.localeCompare(a.time)).slice(0,10)??null;
}
