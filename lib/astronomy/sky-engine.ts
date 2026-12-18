import {Body,Equator,Horizon,Observer,Illumination,SearchRiseSet,SearchAltitude,Rotation_EQJ_EQD,RotateVector,VectorFromSphere,Spherical,EquatorFromVector} from "astronomy-engine";
import {EQUIPMENT_ORDER,type Equipment} from "./observing-profile";
import type {SkyCatalogue,SkyObject,SkyPosition} from "./sky-types";
import {midnight,moveDay} from "./warsaw-time";
import {observationNightBounds} from "./observer-time";
const solar=[
 {id:"ksiezyc",name:"Księżyc",body:Body.Moon,equipment:"eye"},
 {id:"merkury",name:"Merkury",body:Body.Mercury,equipment:"eye"},
 {id:"wenus",name:"Wenus",body:Body.Venus,equipment:"eye"},
 {id:"mars",name:"Mars",body:Body.Mars,equipment:"eye"},
 {id:"jowisz",name:"Jowisz",body:Body.Jupiter,equipment:"eye"},
 {id:"saturn",name:"Saturn",body:Body.Saturn,equipment:"eye"},
 {id:"uran",name:"Uran",body:Body.Uranus,equipment:"binoculars"},
 {id:"neptun",name:"Neptun",body:Body.Neptune,equipment:"telescope"}
] as const;
export const EMPTY_CATALOGUE:SkyCatalogue={fixed:[],solarLinks:{},limited:false};
export function observer(loc:SkyPosition){return new Observer(loc.lat,loc.lon,0)}
function bodyHorizon(body:Body,time:Date,obs:Observer,refraction=true){const eq=Equator(body,time,obs,true,true);return Horizon(time,obs,eq.ra,eq.dec,refraction?"normal":undefined)}
export function fixedHorizon(ra:number,dec:number,time:Date,obs:Observer){
 // Atlas coordinates are ICRS/J2000 approximations in degrees; Horizon requires RA in hours and true equator of date.
 const v=VectorFromSphere(new Spherical(dec,ra,1),time);
 const eq=EquatorFromVector(RotateVector(Rotation_EQJ_EQD(time),v));
 return Horizon(time,obs,eq.ra,eq.dec,"normal");
}
export function skyAt(time:Date,loc:SkyPosition,catalogue:SkyCatalogue,refraction=true){
 const obs=observer(loc),sun=bodyHorizon(Body.Sun,time,obs,false),moon=Illumination(Body.Moon,time).phase_fraction;
 const rotation=catalogue.fixed.length?Rotation_EQJ_EQD(time):null;
 const objects:SkyObject[]=solar.map(p=>{const h=bodyHorizon(p.body,time,obs,refraction);return {id:p.id,name:p.name,kind:"solar",equipment:p.equipment,href:catalogue.solarLinks[p.id],alt:h.altitude,az:h.azimuth,mag:Illumination(p.body,time).mag}});
 for(const p of catalogue.fixed){const v=VectorFromSphere(new Spherical(p.dec,p.ra,1),time);const eq=EquatorFromVector(RotateVector(rotation!,v));const h=Horizon(time,obs,eq.ra,eq.dec,"normal");objects.push({id:p.slug,name:p.name,kind:p.category==="gwiazdy"?"star":"deep",equipment:p.equipment,href:p.href||undefined,note:p.note,noteEn:p.noteEn,source:p.source,constellation:p.constellation,alt:h.altitude,az:h.azimuth,mag:p.magnitude,messier:p.messier,aliases:p.aliases,angularSize:p.angularSize})}
 return {objects,sunAlt:sun.altitude,moonFraction:moon};
}
export function nightTimes(day:string,loc:SkyPosition,zone?:string){
 const bounds=zone?observationNightBounds(day,zone):null;
 if(zone&&!bounds)return {sunset:null,astronomicalDusk:null,astronomicalDawn:null};
 const obs=observer(loc),start=new Date(bounds?.start??(midnight(day)+12*3600000));
 const sunset=SearchRiseSet(Body.Sun,obs,-1,start,1)?.date.getTime()??null;
 const astronomicalDusk=SearchAltitude(Body.Sun,obs,-1,start,1,-18)?.date.getTime()??null;
 const astronomicalDawn=SearchAltitude(Body.Sun,obs,1,start,1,-18)?.date.getTime()??null;
 return {sunset,astronomicalDusk,astronomicalDawn};
}
export function allowed(p:SkyObject,equipment:Equipment){return EQUIPMENT_ORDER[p.equipment]<=EQUIPMENT_ORDER[equipment]}
export function observable(p:SkyObject,sunAlt:number,moonFraction:number){
 if(p.alt<(p.kind==="deep"?20:12))return false;
 if(p.id==="ksiezyc"&&moonFraction<.05)return false;
 return sunAlt<=(p.kind==="deep"?-18:p.kind==="star"?-12:-6);
}
export function projectSky(alt:number,az:number,radius=144,cx=180,cy=180){
 const r=radius*(90-alt)/90,a=az*Math.PI/180;
 return {x:cx-r*Math.sin(a),y:cy-r*Math.cos(a)};
}
function separation(a:SkyObject,b:SkyObject){const k=Math.PI/180;return Math.acos(Math.max(-1,Math.min(1,Math.sin(a.alt*k)*Math.sin(b.alt*k)+Math.cos(a.alt*k)*Math.cos(b.alt*k)*Math.cos((a.az-b.az)*k))))/k}
export type Recommendation={object:SkyObject;time:number;cloud:number|null;score:number};
export function recommendNight(day:string,loc:SkyPosition,catalogue:SkyCatalogue,equipment:Equipment,cloudAt:(t:number)=>number|null){
 // 30-minute slots, local evening through the following morning. Scores are heuristic, not a visibility probability.
 const start=midnight(day)+12*3600000,end=midnight(moveDay(day,1))+12*3600000;
 const best=new Map<string,Recommendation>();
 for(let time=start;time<end;time+=30*60000){
  const sky=skyAt(new Date(time),loc,catalogue);
  if(sky.sunAlt>-6)continue;
  const moon=sky.objects.find(x=>x.id==="ksiezyc"),cloud=cloudAt(time);
  for(const p of sky.objects){
   if(!allowed(p,equipment)||!observable(p,sky.sunAlt,sky.moonFraction))continue;
   // Do not reward an unknown cloud forecast; missing data is still displayed as unknown.
   const moonPenalty=p.kind==="deep"&&moon&&moon.alt>0?sky.moonFraction*(8+Math.max(0,60-separation(p,moon))*.45):0;
   const score=p.alt-(cloud??50)*.35-moonPenalty;
   const old=best.get(p.id);
   if(!old||score>old.score)best.set(p.id,{object:p,time,cloud,score});
  }
 }
 return [...best.values()].sort((a,b)=>b.score-a.score).slice(0,12);
}

/** One object's altitude across the local civil evening and next morning. Actual computed positions, not image interpolation. */
export type SkyPathSample={time:number;alt:number;az:number;sunAlt:number};
export function objectNightPath(id:string,day:string,loc:SkyPosition,catalogue:SkyCatalogue,zone?:string):SkyPathSample[]{
 const bounds=zone?observationNightBounds(day,zone):null;
 if(zone&&!bounds)return [];
 const start=bounds?.start??(midnight(day)+12*3600000),end=bounds?.end??(midnight(moveDay(day,1))+12*3600000);
 const planet=solar.find(p=>p.id===id),fixed=catalogue.fixed.find(p=>p.slug===id);
 if(!planet&&!fixed)return [];
 const obs=observer(loc),samples:SkyPathSample[]=[];
 for(let t=start;t<=end;t+=15*60000){const date=new Date(t),h=planet?bodyHorizon(planet.body,date,obs):fixedHorizon(fixed!.ra,fixed!.dec,date,obs);samples.push({time:t,alt:h.altitude,az:h.azimuth,sunAlt:bodyHorizon(Body.Sun,date,obs,false).altitude})}
 return samples;
}
