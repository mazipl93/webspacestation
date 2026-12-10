import {AstroTime,Observer,Rotation_EQJ_HOR,RotateVector,Vector} from "astronomy-engine";
import {eqVector,wrap} from "./geometry";
import type {SkyPosition} from "@/lib/astronomy/sky-types";
export type Vec3=[number,number,number];
export function horizonBasis(time:Date,loc:SkyPosition):[Vec3,Vec3,Vec3]{
 const t=new AstroTime(time),r=Rotation_EQJ_HOR(t,new Observer(loc.lat,loc.lon,0));
 const basis=(x:number,y:number,z:number):Vec3=>{const v=RotateVector(r,new Vector(x,y,z,t));return [-v.y,v.z,-v.x]};
 return [basis(1,0,0),basis(0,1,0),basis(0,0,1)];
}
export function catalogueDirection(ra:number,dec:number,basis:[Vec3,Vec3,Vec3]):Vec3{const v=eqVector(ra,dec);return [0,1,2].map(i=>basis[0][i]*v[0]+basis[1][i]*v[1]+basis[2][i]*v[2]) as Vec3}
export function horizontalAngles(v:Vec3){return {alt:Math.asin(Math.max(-1,Math.min(1,v[1])))*180/Math.PI,az:wrap(Math.atan2(v[0],-v[2])*180/Math.PI)}}
