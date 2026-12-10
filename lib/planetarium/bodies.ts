import {Body,Equator,Horizon,Observer,RotationAxis} from "astronomy-engine";
import {direction,RAD,eqVector} from "./geometry";
import {catalogueDirection,type Vec3} from "./star-transform";
import type {SkyObject,SkyPosition} from "@/lib/astronomy/sky-types";
const AU_KM=149597870.7;
export const BODY_DATA={
 slonce:{body:Body.Sun,radius:695700,color:[1,.87,.53],texture:"sun"},
 ksiezyc:{body:Body.Moon,radius:1737.4,color:[.72,.72,.69],texture:"moon"},
 merkury:{body:Body.Mercury,radius:2439.7,color:[.64,.60,.54],texture:"mercury"},
 wenus:{body:Body.Venus,radius:6051.8,color:[.92,.83,.62],texture:"venus"},
 mars:{body:Body.Mars,radius:3389.5,color:[.83,.41,.25],texture:"mars"},
 jowisz:{body:Body.Jupiter,radius:69911,color:[.92,.73,.53],texture:"jupiter"},
 saturn:{body:Body.Saturn,radius:58232,color:[.91,.80,.58],texture:"saturn"},
 uran:{body:Body.Uranus,radius:25362,color:[.56,.86,.88],texture:"uranus"},
 neptun:{body:Body.Neptune,radius:24622,color:[.40,.56,.88],texture:"neptune"}
} as const;
export type BodyDisc={id:keyof typeof BODY_DATA;direction:Vec3;diameter:number;light:Vec3;axis:Vec3;prime:Vec3;east:Vec3;alt:number;phase:number};
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Vec3,b:Vec3):Vec3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(v:Vec3):Vec3=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n) as Vec3};
export function angularDiameter(radiusKm:number,distanceAu:number){return 2*Math.asin(Math.min(1,radiusKm/(distanceAu*AU_KM)))/RAD}
export function bodyDiscs(time:Date,loc:SkyPosition,basis:[Vec3,Vec3,Vec3],objects:SkyObject[]):BodyDisc[]{
 const obs=new Observer(loc.lat,loc.lon,0),sunEq=Equator(Body.Sun,time,obs,true,true),sunH=Horizon(time,obs,sunEq.ra,sunEq.dec),sunV=direction(sunH.altitude,sunH.azimuth).map(x=>x*sunEq.dist) as Vec3;
 return (Object.keys(BODY_DATA) as (keyof typeof BODY_DATA)[]).flatMap(id=>{
  const data=BODY_DATA[id],p=objects.find(o=>o.id===id);if(!p)return [];
  const eq=id==="slonce"?sunEq:Equator(data.body,time,obs,true,true),h=Horizon(time,obs,eq.ra,eq.dec);
  const geom=direction(h.altitude,h.azimuth),v=geom.map(x=>x*eq.dist) as Vec3,light=unit(sunV.map((x,i)=>x-v[i]) as Vec3);
  const rot=RotationAxis(data.body,time),pole=catalogueDirection(rot.ra*15,rot.dec,basis),node=catalogueDirection(rot.ra*15+90,0,basis),q=cross(pole,node),w=rot.spin*RAD;
  const prime=unit(node.map((x,i)=>x*Math.cos(w)+q[i]*Math.sin(w)) as Vec3),east=unit(cross(pole,prime));
  return [{id,direction:direction(p.alt,p.az),alt:p.alt,diameter:angularDiameter(data.radius,eq.dist),light,axis:pole,prime,east,phase:id==="slonce"?1:(1-dot(geom,light))/2}];
 });
}
