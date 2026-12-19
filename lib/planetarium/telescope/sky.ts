import {AstroTime,Rotation_EQJ_EQD,RotateVector,Vector,EquatorFromVector} from "astronomy-engine";
import {direction,eqVector,wrap} from "../geometry";
import {horizonBasis,catalogueDirection,horizontalAngles,type Vec3} from "../star-transform";
import type {MountContext} from "./core.mjs";
const date=(ctx:MountContext)=>new Date(ctx.time??Date.now());
const frameBasis=(ctx:MountContext):[Vec3,Vec3,Vec3]=>ctx.basis?.length===3?[ctx.basis[0],ctx.basis[1],ctx.basis[2]]:horizonBasis(date(ctx),ctx);
export function mountHorizontal(ra:number,dec:number,ctx:MountContext){return horizontalAngles(catalogueDirection(ra*15,dec,frameBasis(ctx)))}
export function mountEquatorial(az:number,alt:number,ctx:MountContext){
 const v=direction(alt,az),b=frameBasis(ctx),e=b.map(p=>p.reduce((s,x,i)=>s+x*v[i],0));
 return {ra:wrap(Math.atan2(e[1],e[0])*180/Math.PI)/15,dec:Math.asin(Math.max(-1,Math.min(1,e[2])))*180/Math.PI};
}
// For simulator protocol exercises only: precession and nutation, not a fully calibrated
// physical pointing model (annual aberration/refraction and mount model are not validated).
export function simulatorDateFrame(ra:number,dec:number,time:number){
 const t=new AstroTime(new Date(time)),v=eqVector(ra*15,dec),e=EquatorFromVector(RotateVector(Rotation_EQJ_EQD(t),new Vector(v[0],v[1],v[2],t)));
 return {raDate:e.ra,decDate:e.dec};
}

import {Equator,Observer,Rotation_EQD_EQJ} from "astronomy-engine";
import {BODY_DATA} from "../bodies";
import {galileanMoons,GALILEAN_IDS} from "../jupiter-moons";
import {outerMoons,outerIds} from "../outer-moons";
import {angularDistance,type MountState,type MountTarget} from "./core.mjs";

type SiteTime=Pick<MountContext,"lat"|"lon"|"time">;
export function solarMountTarget(id:string,name:string,c:SiteTime):MountTarget|null{
 if(c.time===null||!Number.isFinite(c.time)||id==="slonce")return null;
 const when=new Date(c.time),ctx={...c,speed:1,target:null,sunAlt:NaN,sunAz:NaN};
 let eq:{ra:number;dec:number};
 if(Object.prototype.hasOwnProperty.call(BODY_DATA,id)){
  const body=BODY_DATA[id as keyof typeof BODY_DATA].body;
  eq=Equator(body,when,new Observer(c.lat,c.lon,0),false,true);
 }else{
  const moon=GALILEAN_IDS.has(id)?galileanMoons(when,c,false).find(m=>m.id===id&&!m.occulted):
   outerIds.has(id)?outerMoons(when,c,id,false)[0]:null;
  if(!moon)return null;
  eq=mountEquatorial(moon.az,moon.alt,ctx);
 }
 const {ra,dec}=eq;
 return {movingId:id,name,ra,dec,...simulatorDateFrame(ra,dec,c.time),...mountHorizontal(ra,dec,ctx)};
}

// Convert the sampled axes once at their epoch. A mount's position must never
// depend on what the user has selected or where the camera is looking.
export function measuredJ2000(s:MountState){
 if(s.frame===2)return {ra:s.ra,dec:s.dec};
 if(s.frame!==1)return null;
 const t=new AstroTime(new Date(s.at)),v=eqVector(s.ra*15,s.dec);
 const e=EquatorFromVector(RotateVector(Rotation_EQD_EQJ(t),new Vector(...v as [number,number,number],t)));
 return {ra:e.ra,dec:e.dec};
}
export function estimating(s:MountState){
 return (s.mode==="alpaca"||s.mode==="alpaca-sim")&&s.tracking&&!s.slewing&&!s.parked&&
  (s.frame===1||s.frame===2)&&(s.rate===0||s.rate==null);
}
export function projectMount(s:MountState,c:MountContext,now=Date.now()){
 if(c.speed!==1||c.time===null||!(Math.abs(c.time-now)<=5000)||!(now-s.at>=0&&now-s.at<=3000)||
    s.lat===null||s.lon===null||!(Math.abs(s.lat-c.lat)<=.1&&Math.abs(((s.lon-c.lon+540)%360)-180)<=.1))return null;
 const eq=estimating(s)?measuredJ2000(s):null;
 return eq?{...s,...mountHorizontal(eq.ra,eq.dec,c)}:s;
}
export function axisError(s:MountState,target:MountTarget,c:MountContext){
 const eq=measuredJ2000(s);
 const p=target.movingId?solarMountTarget(target.movingId,target.name,{...c,time:s.at}):target;
 return eq&&p?angularDistance(eq.ra*15,eq.dec,p.ra*15,p.dec)*3600:null;
}
