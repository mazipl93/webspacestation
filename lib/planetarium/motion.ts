import type {SkyObject} from "@/lib/astronomy/sky-types";
import type {Vec3} from "./star-transform";
import type {BodyDisc} from "./bodies";
import {direction} from "./geometry";
import {horizontalAngles} from "./star-transform";

export function blend(a:Vec3,b:Vec3,t:number):Vec3{
 const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;
 const n=Math.hypot(x,y,z)||1;
 return [x/n,y/n,z/n];
}
// Interpolate unit vectors, never the numerical bearing at north or at the zenith.
export function between(a:SkyObject[],b:SkyObject[]){
 const byId=new Map(b.map(p=>[p.id,p]));
 const pairs=a.map(p=>{
  const q=byId.get(p.id)??p;
  return [direction(p.alt,p.az),direction(q.alt,q.az)] as const;
 });
 return (t:number)=>a.map((p,i)=>({...p,...horizontalAngles(blend(pairs[i][0],pairs[i][1],t))}));
}
export function moveDiscs(a:BodyDisc[],b:BodyDisc[],t:number){
 return a.map((d,i)=>{
  const e=b[i];if(e?.id!==d.id)return d;
  return {...d,alt:d.alt+(e.alt-d.alt)*t,direction:blend(d.direction,e.direction,t),axis:blend(d.axis,e.axis,t),prime:blend(d.prime,e.prime,t),east:blend(d.east,e.east,t),light:blend(d.light,e.light,t)};
 });
}
