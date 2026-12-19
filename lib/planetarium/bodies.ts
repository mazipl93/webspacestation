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
 pluton:{body:Body.Pluto,radius:1188.3,color:[.72,.60,.48],texture:"moons/pluto.webp"},
 neptun:{body:Body.Neptune,radius:24622,color:[.40,.56,.88],texture:"neptune"}
} as const;
// Mean radii (km) from JPL planetary satellite physical parameters.
export const MOON_DATA={
 fobos:["mars",11.08,"mar1kuu2"],dejmos:["mars",6.2,"mar2kuu2"],
 io:["jowisz",1821.6,"io"],europa:["jowisz",1560.8,"europa"],ganimedes:["jowisz",2634.1,"ganymede"],kallisto:["jowisz",2410.3,"callisto"],
 mimas:["saturn",198.2,"sat1vuu2"],enceladus:["saturn",252.1,"enceladus"],tetyda:["saturn",531.1,"tethys"],dione:["saturn",561.4,"dione"],rea:["saturn",763.5,"rhea"],tytan:["saturn",2574.76,"titan"],japet:["saturn",734.5,"iapetus"],
 ariel:["uran",578.9,"ariel"],umbriel:["uran",584.7,"umbriel"],tytania:["uran",788.9,"titania"],oberon:["uran",761.4,"oberon"],miranda:["uran",235.8,"miranda"],
 tryton:["neptun",1353.4,"triton"],charon:["pluton",606,"charon"]
} as const;
export type MoonPosition=SkyObject&{distanceAu:number;geometricAlt:number};
export type BodyDisc={id:keyof typeof BODY_DATA|keyof typeof MOON_DATA;depth?:number;direction:Vec3;diameter:number;light:Vec3;axis:Vec3;prime:Vec3;east:Vec3;alt:number;phase:number};
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Vec3,b:Vec3):Vec3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(v:Vec3):Vec3=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n) as Vec3};
export function angularDiameter(radiusKm:number,distanceAu:number){return 2*Math.asin(Math.min(1,radiusKm/(distanceAu*AU_KM)))/RAD}
export function bodyDiscs(time:Date,loc:SkyPosition,basis:[Vec3,Vec3,Vec3],objects:SkyObject[],moons:MoonPosition[]=[]):BodyDisc[]{
 const obs=new Observer(loc.lat,loc.lon,0),sunEq=Equator(Body.Sun,time,obs,true,true),sunH=Horizon(time,obs,sunEq.ra,sunEq.dec),sunV=direction(sunH.altitude,sunH.azimuth).map(x=>x*sunEq.dist) as Vec3;
 const centres=new Map<string,{v:Vec3;distance:number;axis:Vec3}>();
 const result:BodyDisc[]=(Object.keys(BODY_DATA) as (keyof typeof BODY_DATA)[]).flatMap(id=>{
  const data=BODY_DATA[id],p=objects.find(o=>o.id===id);if(!p)return [];
  const eq=id==="slonce"?sunEq:Equator(data.body,time,obs,true,true),h=Horizon(time,obs,eq.ra,eq.dec);
  const geom=direction(h.altitude,h.azimuth),v=geom.map(x=>x*eq.dist) as Vec3,light=unit(sunV.map((x,i)=>x-v[i]) as Vec3);
  const rot=RotationAxis(data.body,time),pole=catalogueDirection(rot.ra*15,rot.dec,basis),node=catalogueDirection(rot.ra*15+90,0,basis),q=cross(pole,node),w=rot.spin*RAD;
  const prime=unit(node.map((x,i)=>x*Math.cos(w)+q[i]*Math.sin(w)) as Vec3),east=unit(cross(pole,prime));
  centres.set(id,{v,distance:eq.dist,axis:pole});
  return [{id,direction:direction(p.alt,p.az),alt:p.alt,diameter:angularDiameter(data.radius,eq.dist),light,axis:pole,prime,east,phase:id==="slonce"?1:(1-dot(geom,light))/2}];
 });

 for(const moon of moons){
  const id=moon.id as keyof typeof MOON_DATA, spec=MOON_DATA[id];
  if(!spec)continue;
  const centre=centres.get(spec[0]);if(!centre)continue;
  const geom=direction(moon.geometricAlt,moon.az);
  const position=geom.map(x=>x*moon.distanceAu) as Vec3;
  const light=unit(sunV.map((x,i)=>x-position[i]) as Vec3);
  // Approximate synchronous rotation: face the parent, using its equator as reference.
  const axis=spec[0]==="neptun"?centre.axis.map(x=>-x) as Vec3:centre.axis;
  const toward=centre.v.map((x,i)=>x-position[i]) as Vec3;
  const east=unit(cross(axis,toward)),prime=unit(cross(east,axis));
  result.push({id,direction:direction(moon.alt,moon.az),alt:moon.alt,diameter:angularDiameter(spec[1],moon.distanceAu),
   light,axis,prime,east,phase:Math.min(1,Math.max(0,(1-dot(geom,light))/2)),
   depth:70*moon.distanceAu/centre.distance});
 }
 return result;
}
