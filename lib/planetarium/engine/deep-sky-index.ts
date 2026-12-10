import {eqVector} from "../geometry";
import type {Vec3} from "../star-transform";
import type {NgcEntry} from "../survey";
import {SpatialIndex} from "./spatial-index";
export function parseDeepSkyCatalogue(value:unknown):NgcEntry[]{
 if(!Array.isArray(value)||!value.length||value.length>100000)throw Error("Invalid deep sky catalogue");
 const result:NgcEntry[]=[],seen=new Set<string>();
 for(const r of value){if(!r||typeof r.id!=="string"||! /^(NGC|IC)\s*\d+[A-Z0-9]*$/i.test(r.id)||typeof r.name!=="string"||typeof r.type!=="string"||typeof r.ra!=="number"||!Number.isFinite(r.ra)||r.ra<0||r.ra>=360||typeof r.dec!=="number"||!Number.isFinite(r.dec)||Math.abs(r.dec)>90||(r.size!==null&&(typeof r.size!=="number"||!Number.isFinite(r.size)||r.size<0))||(r.mag!==null&&r.mag!==undefined&&(typeof r.mag!=="number"||!Number.isFinite(r.mag))))continue;
 const key=r.id.toUpperCase().replace(/\s/g,"");if(seen.has(key))continue;seen.add(key);result.push(r)}
 if(!result.length)throw Error("No valid deep sky objects");return result;
}
export class DeepSkyIndex{
 private index:SpatialIndex<NgcEntry>;
 constructor(readonly rows:readonly NgcEntry[]){this.index=new SpatialIndex(rows.map(r=>({value:r,center:eqVector(r.ra,r.dec),radius:0})))}
 query(forward:Vec3,radius:number,limit=20){
 const result=this.index.query(forward,Math.min(Math.PI,Math.max(0,radius)));
 const matches=result.matches.sort((a,b)=>a.distance-b.distance).slice(0,limit).map(x=>({object:x.value,distanceDeg:x.distance*180/Math.PI}));
 return {matches,total:result.matches.length,examined:result.examined};
 }
}
