import {Equator,Observer} from "astronomy-engine";
import {BODY_DATA} from "./bodies";
import {STAR_BY_ID} from "./named-stars";
import {withMessierCatalogue} from "./messier";
import type {SkyCatalogue,SkyObject,SkyPosition} from "@/lib/astronomy/sky-types";
import type {SkyPathSample} from "@/lib/astronomy/sky-engine";
import type {StarRow} from "./star-catalogue";
export function equatorialInfo(object:SkyObject,time:Date,loc:SkyPosition,catalogue:SkyCatalogue,row?:StarRow|null){
 if(row)return {ra:row[0]/15,dec:row[1],epoch:"J2000",distanceAu:undefined};
 const named=STAR_BY_ID.get(object.id);if(named)return {ra:named.ra/15,dec:named.dec,epoch:"J2000",distanceAu:undefined};
 if(Object.hasOwn(BODY_DATA,object.id)){const b=BODY_DATA[object.id as keyof typeof BODY_DATA],e=Equator(b.body,time,new Observer(loc.lat,loc.lon,0),true,true);return {ra:e.ra,dec:e.dec,epoch:"daty",distanceAu:e.dist}}
 const fixed=withMessierCatalogue(catalogue).fixed.find(p=>p.slug===object.id);if(fixed)return {ra:fixed.ra/15,dec:fixed.dec,epoch:"J2000",distanceAu:undefined};
 return undefined;
}
export function horizonEvents(samples:SkyPathSample[]){
 let rise:number|undefined,set:number|undefined;
 for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i];if((a.alt<0)!==(b.alt<0)){const t=a.time+(b.time-a.time)*(-a.alt)/(b.alt-a.alt);if(b.alt>=0&&rise===undefined)rise=t;if(b.alt<0&&set===undefined)set=t}}
 const state=!samples.length?"unavailable":samples.every(x=>x.alt>=0)?"above":samples.every(x=>x.alt<0)?"below":"crossing";
 return {rise,set,state};
}
export function parseCatalogueQuery(value:string){const m=value.trim().match(/^(HYG|HIP|HD|HR)\s*[- ]?\s*(\d{1,7})$/i);return m?{key:m[1].toUpperCase()+Number(m[2]),shard:Number(m[2])%16}:null}

/** Canonical Tycho-2 ID with decimal components, independently sharded. */
export function parseTychoQuery(value:string){
 const m=value.trim().match(/^TYC(?:HO)?[\s-]+(\d{1,4})[\s-]+(\d{1,5})[\s-]+([1-3])$/i);
 if(!m)return null;
 const a=Number(m[1]),b=Number(m[2]),c=Number(m[3]);
 if(a<1||a>9537||b<1||b>12121)return null;
 const key=a+"-"+b+"-"+c;
 let h=2166136261;for(const char of key)h=Math.imul(h^char.charCodeAt(0),16777619)>>>0;
 return {key,shard:h&63};
}
