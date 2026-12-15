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
