import {AstroTime,Observer,ObserverVector,RotateVector,Rotation_EQJ_EQD,EquatorFromVector,Horizon,Vector} from "astronomy-engine";
import type {SkyPosition,SkyObject} from "@/lib/astronomy/sky-types";

export const moons=[
 ["fobos","Fobos","Phobos","Marsa"],["dejmos","Dejmos","Deimos","Marsa"],
 ["mimas","Mimas","Mimas","Saturna"],["enceladus","Enceladus","Enceladus","Saturna"],
 ["tetyda","Tetyda","Tethys","Saturna"],["dione","Dione","Dione","Saturna"],
 ["rea","Rea","Rhea","Saturna"],["tytan","Tytan","Titan","Saturna"],["japet","Japet","Iapetus","Saturna"],
 ["ariel","Ariel","Ariel","Urana"],["umbriel","Umbriel","Umbriel","Urana"],
 ["tytania","Tytania","Titania","Urana"],["oberon","Oberon","Oberon","Urana"],["miranda","Miranda","Miranda","Urana"],
 ["tryton","Tryton","Triton","Neptuna"],["charon","Charon","Charon","Plutona"]
];
export const outerIds=new Set(moons.map(m=>m[0]));
const tables=new Map<string,{step:number;data:Float64Array}>();
export function loadTables(bytes:ArrayBuffer){
 const view=new Float64Array(bytes);
 let offset=0;
 const result=new Map<string,{step:number;data:Float64Array}>();
 for(const [id] of moons){
  const step=view[offset++],count=view[offset++];
  if(![20,45,60,90].includes(step)||count!==(bytes.byteLength===1072384?62:397)*1440/step+1)throw Error("Invalid ephemeris");
  const data=view.subarray(offset,offset+count*6);offset+=count*6;
  if(!data.every(Number.isFinite))throw Error("Invalid vector");
  result.set(id,{step,data});
 }
 if(offset!==view.length)throw Error("Incomplete ephemeris");
 for(const [k,v] of result)tables.set(k,v);
}
// Apparent ICRF vectors (LT+S), geocentric AU, AU/day. TDB differs from TT by <2 ms.
export function vectorAt(id:string,tt:number){
 const table=tables.get(id);if(!table)return;
 const {step,data}=table;
 const index=(tt-(2461375.5-2451545))*1440/step;
 if(index<0||index>data.length/6-1)return;
 const i=Math.min(Math.floor(index),data.length/6-2),t=index-i,j=i*6;
 return [0,1,2].map(k=>(1-t)**2*((1+2*t)*data[j+k]+t*step/1440*data[j+k+3])+t*t*((3-2*t)*data[j+k+6]+(t-1)*step/1440*data[j+k+9]));
}
export function outerMoons(date:Date,loc:SkyPosition,only?:string,refraction=true):import("./bodies").MoonPosition[]{
 if(!tables.size)return [];
 const time=new AstroTime(date),obs=new Observer(loc.lat,loc.lon,0),site=ObserverVector(time,obs,false),rot=Rotation_EQJ_EQD(time);
 const out:import("./bodies").MoonPosition[]=[];
 const parentEn:Record<string,string>={Marsa:"Mars",Saturna:"Saturn",Urana:"Uranus",Neptuna:"Neptune",Plutona:"Pluto"};
 for(const [id,name,aliases,parent] of moons){
  if(only&&only!==id)continue;
  const v=vectorAt(id,time.tt);if(!v)continue;
  const eq=EquatorFromVector(RotateVector(rot,new Vector(v[0]-site.x,v[1]-site.y,v[2]-site.z,time)));
  const h=Horizon(time,obs,eq.ra,eq.dec,refraction?"normal":undefined);
  out.push({id,name,distanceAu:eq.dist,geometricAlt:Horizon(time,obs,eq.ra,eq.dec).altitude,aliases,kind:"solar",alt:h.altitude,az:h.azimuth,equipment:"telescope",source:"https://ssd.jpl.nasa.gov/horizons/",noteEn:"Moon of "+parentEn[parent]+". Observer distance: "+eq.dist.toFixed(4)+" au. Position from JPL Horizons (December 2026 through December 2027). Planetary occultations are not modelled.",note:"Księżyc "+parent+". Odległość od obserwatora "+eq.dist.toFixed(4)+" au. Pozycja według JPL Horizons (grudzień 2026 – grudzień 2027). Model nie uwzględnia zakryć przez planetę."});
 }
 return out;
}
