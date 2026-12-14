import type {FixedSkyObject,SkyCatalogue} from "@/lib/astronomy/sky-types";
import {validateMinorOrbit,validateTleOrbit,type MovingTarget} from "./user-motion";

export const USER_TARGET_KEY="wss.observatory.targets.v1";
export const MAX_USER_TARGETS=200;
export const MAX_TARGET_FILE_BYTES=512*1024;
export type FixedUserTarget={id:string;name:string;ra:number;dec:number;kind:"star"|"deep";note:string;magnitude?:number};
export type UserTarget=FixedUserTarget|MovingTarget;
type WithoutId<T>=T extends {id:string}?Omit<T,"id">:never;
export type UserTargetInput=WithoutId<UserTarget>;
export function isMovingTarget(target:UserTarget):target is MovingTarget{return target.kind!=="star"&&target.kind!=="deep"}
export function isUserTargetId(id:string){return /^user-[a-f0-9]{32}$/.test(id)}
export function validateUserTarget(value:unknown):UserTarget{
 if(!value||typeof value!=="object")throw Error("Nieprawidłowy obiekt.");
 const p=value as Partial<FixedUserTarget>&{kind?:unknown;orbit?:unknown;tle?:unknown};
 const kind=(value as {kind?:unknown}).kind;
 if(typeof p.id!=="string"||!isUserTargetId(p.id))throw Error("Nieprawidłowy identyfikator obiektu.");
 if(typeof p.name!=="string"||!p.name.trim()||p.name.length>120||/[\u0000-\u001f\u007f]/.test(p.name))throw Error("Podaj nazwę (do 120 znaków).");
 if(typeof p.note!=="string"||p.note.length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(p.note))throw Error("Opis może mieć do 1000 znaków.");
 if(p.magnitude!==undefined&&(typeof p.magnitude!=="number"||!Number.isFinite(p.magnitude)||p.magnitude< -30||p.magnitude>40))throw Error("Nieprawidłowa jasność.");
 const common={id:p.id,name:p.name.trim(),note:p.note.trim(),...(p.magnitude===undefined?{}:{magnitude:p.magnitude})};
 if(kind==="comet"||kind==="asteroid")return {...common,kind,orbit:validateMinorOrbit(p.orbit,kind)};
 if(kind==="satellite")return {...common,kind,tle:validateTleOrbit(p.tle)};
 if(kind!=="star"&&kind!=="deep")throw Error("Nieprawidłowy typ obiektu.");
 if(typeof p.ra!=="number"||!Number.isFinite(p.ra)||p.ra<0||p.ra>=360)throw Error("Rektascensja musi należeć do zakresu 0–360° (bez 360°).");
 if(typeof p.dec!=="number"||!Number.isFinite(p.dec)||Math.abs(p.dec)>90)throw Error("Deklinacja musi należeć do zakresu −90–90°.");
 return {...common,ra:p.ra,dec:p.dec,kind};
}
export function createUserTarget(input:UserTargetInput):UserTarget{
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 const id="user-"+Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
 return validateUserTarget({...input,id});
}
export function parseUserTargetFile(raw:string):UserTarget[]{
 if(new TextEncoder().encode(raw).length>MAX_TARGET_FILE_BYTES)throw Error("Plik przekracza 512 KiB.");
 const data=JSON.parse(raw);
 if(!data||data.schema!==1||!Array.isArray(data.targets)||data.targets.length>MAX_USER_TARGETS)throw Error("Nieprawidłowy format lub limit 200 obiektów.");
 const seen=new Set<string>();
 return data.targets.map((x:unknown)=>{
  const t=validateUserTarget(x);
  if(seen.has(t.id))throw Error("Powtórzony identyfikator.");
  seen.add(t.id);return t;
 });
}
export function serializeUserTargets(targets:UserTarget[]){
 const raw=JSON.stringify({schema:1,targets});
 parseUserTargetFile(raw);
 return raw;
}
export function loadUserTargets(storage:Pick<Storage,"getItem">):UserTarget[]{
 const raw=storage.getItem(USER_TARGET_KEY);
 return raw===null?[]:parseUserTargetFile(raw);
}
export function saveUserTargets(storage:Pick<Storage,"setItem">,targets:UserTarget[]){
 storage.setItem(USER_TARGET_KEY,serializeUserTargets(targets));
}
export function mergeUserTargets(current:UserTarget[],incoming:UserTarget[]){
 const all=new Map(current.map(t=>[t.id,t]));
 for(const p of incoming){
  const t=validateUserTarget(p);
  const old=all.get(t.id);
  if(old&&JSON.stringify(validateUserTarget(old))!==JSON.stringify(t))throw Error("Konflikt identyfikatora. Import nie nadpisuje istniejących obiektów.");
  all.set(t.id,t);
 }
 const result=[...all.values()];
 if(result.length>MAX_USER_TARGETS)throw Error("Limit 200 obiektów.");
 serializeUserTargets(result);return result;
}
export function withUserTargets(catalogue:SkyCatalogue,targets:UserTarget[]):SkyCatalogue{
 if(!targets.length)return catalogue;
 const existing=new Set(catalogue.fixed.map(f=>f.slug));
 const rows:FixedSkyObject[]=targets.filter((t):t is FixedUserTarget=>!isMovingTarget(t)&&!existing.has(t.id)).map(t=>({
  slug:t.id,name:t.name,ra:t.ra,dec:t.dec,category:t.kind==="star"?"gwiazdy":"deep",
  href:"",constellation:"",equipment:"telescope",note:t.note,source:"user",magnitude:t.magnitude
 }));
 return {...catalogue,fixed:[...catalogue.fixed,...rows]};
}
