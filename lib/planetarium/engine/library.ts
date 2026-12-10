import {assetUrl} from "./assets";
import type {OpticalField} from "../optical-geometry";
export type LibraryField=OpticalField&{sha256:string;calibration:"approximate"|"avm"|"plate-solved";tiled:boolean};
export type OpticalLibrary={schema:1;revision:string;fields:LibraryField[]};
const hex=(v:unknown):v is string=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const id=(v:unknown):v is string=>typeof v==="string"&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(v);
const str=(v:unknown,max=500):v is string=>typeof v==="string"&&v.length>0&&v.length<=max;
const url=(v:unknown):v is string=>{try{return typeof v==="string"&&v.length<=2048&&new URL(v).protocol==="https:"}catch{return false}};
const num=(v:unknown,min:number,max:number):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
export function parseLibrary(value:unknown):OpticalLibrary|null{
 if(!value||typeof value!=="object")return null;
 const p=value as Partial<OpticalLibrary>;
 if(p.schema!==1||!hex(p.revision)||!Array.isArray(p.fields)||p.fields.length>100000)return null;
 const seen=new Set<string>();
 for(const f of p.fields){if(!f||!id(f.id)||seen.has(f.id)||!str(f.asset,100)||!str(f.name)||!num(f.ra,0,359.99999999999994)||!num(f.dec,-90,90)||!num(f.width,.000001,180)||!num(f.height,.000001,180)||!num(f.northRight,-360,360)||!str(f.credit)||!url(f.source)||!url(f.download)||f.license!=="CC BY 4.0"||!hex(f.sha256)||!["approximate","avm","plate-solved"].includes(f.calibration)||typeof f.tiled!=="boolean")return null;seen.add(f.id)}
 return p as OpticalLibrary;
}
export async function loadOpticalLibrary(signal:AbortSignal){
 const r=await fetch(assetUrl("optical/library.json"),{signal,cache:"no-cache",credentials:"same-origin"});
 if(!r.ok)throw Error("Optical library unavailable");
 const p=parseLibrary(await r.json());if(!p)throw Error("Unsupported optical library");return p;
}
