import type {StarRow} from "./star-catalogue";
import {catalogueDirection,horizontalAngles,horizonBasis} from "./star-transform";
import type {SkyPosition,SkyObject} from "@/lib/astronomy/sky-types";
import {midnight,moveDay} from "@/lib/astronomy/warsaw-time";
import {observationNightBounds} from "@/lib/astronomy/observer-time";
import type {SkyPathSample} from "@/lib/astronomy/sky-engine";
import {Body,Equator,Horizon,Observer} from "astronomy-engine";
export type StarMetadata={hyg?:number;tyc?:string;estimatedJohnson?:boolean;hip?:number;hd?:number;hr?:number;name?:string;bayer?:string;flam?:string;con?:string;spectrum?:string;distance?:number};
export function starKey(r:StarRow){return [r[0],r[1],r[2]].map(n=>n.toFixed(5)).join(":")}
export function catalogueStarId(r:StarRow){return "catalogue-star-"+starKey(r)}
export function starObject(r:StarRow,time:Date,loc:SkyPosition,meta?:StarMetadata):SkyObject{
 const name=meta?.name||(meta?.hip?"HIP "+meta.hip:meta?.hd?"HD "+meta.hd:meta?.hyg?"HYG "+meta.hyg:meta?.tyc?"TYC "+meta.tyc:"Gwiazda katalogowa");
 return {id:catalogueStarId(r),name,kind:"star",equipment:r[2]>8?"telescope":r[2]>6?"binoculars":"eye",mag:r[2],constellation:meta?.con,...horizontalAngles(catalogueDirection(r[0],r[1],horizonBasis(time,loc)))};
}
export function catalogueStarPath(r:StarRow,day:string,loc:SkyPosition,zone?:string):SkyPathSample[]{
 const bounds=zone?observationNightBounds(day,zone):null;
 if(zone&&!bounds)return [];
 const start=bounds?.start??(midnight(day)+12*3600000),end=bounds?.end??(midnight(moveDay(day,1))+12*3600000),obs=new Observer(loc.lat,loc.lon,0),samples:SkyPathSample[]=[];
 for(let t=start;t<=end;t+=15*60000){const date=new Date(t),eq=Equator(Body.Sun,date,obs,true,true);samples.push({time:t,...horizontalAngles(catalogueDirection(r[0],r[1],horizonBasis(date,loc))),sunAlt:Horizon(date,obs,eq.ra,eq.dec).altitude})}return samples;
}
export function starColor(bv:number|null):[number,number,number]{
 if(bv===null)return [1,1,1];
 const stops:[number,number,number,number][]=[[-.4,.62,.76,1],[0,.78,.87,1],[.35,.96,.97,1],[.65,1,.91,.74],[1.1,1,.70,.43],[1.7,1,.49,.25],[2.5,1,.34,.16]];
 for(let i=1;i<stops.length;i++){const a=stops[i-1],b=stops[i];if(bv<=b[0]){const t=Math.max(0,Math.min(1,(bv-a[0])/(b[0]-a[0])));return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t]}}
 return [1,.34,.16];
}
