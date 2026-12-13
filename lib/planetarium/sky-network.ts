import {nativeBridge} from "./engine/native-bridge";
import hashes from "@/data/planetarium/plate-hashes.json";
import {OPTICAL_FIELDS} from "./optical-geometry";
import type {SkyCatalogue} from "@/lib/astronomy/sky-types";

import {parseLibrary,type OpticalLibrary,type LibraryField} from "./engine/library";
import {appendNgc} from "./messier";
// Keep supplementary targets outside the CMS row limit and never cache them twice.
export function withRemoteTargets(c:SkyCatalogue&{plates?:unknown}){
 const remote=parseLibrary((c as SkyCatalogue&{plates?:unknown}).plates);
 if(!remote)return c;
 const fixed=[...c.fixed];
 appendNgc(fixed,remote.fields.filter(f=>!Object.hasOwn(hashes,f.id)&&!f.tiled&&f.calibration!=="approximate"));
 return {...c,fixed};
}
const extra=new Map<string,LibraryField>();
export function mergeLibrary(base:OpticalLibrary,catalogue:SkyCatalogue):OpticalLibrary{
 const remote=parseLibrary((catalogue as SkyCatalogue&{plates?:unknown}).plates);
 if(!remote)return base;
 extra.clear();
 for(const f of remote.fields){
  if(Object.hasOwn(hashes,f.id)||f.calibration==="approximate"||f.tiled)continue;
  if(!/^m[0-9]+$/.test(f.id)&&!catalogue.fixed.some(o=>o.slug===f.id))continue;
  extra.set(f.id,f);
 }
 return extra.size?{schema:1,revision:remote.revision,fields:[...base.fields,...extra.values()]}:base;
}
export function preview(id:string){
 return (extra.has(id)?origin():"")+"/planetarium/optical/"+id+"/512.webp";
}
export const portal="https://webspacestation-free-staging.dawidm948.workers.dev";
export const origin=()=>nativeBridge()?portal:"";
export type Mode="auto"|"wifi"|"offline";
export function networkMode():Mode{
 try{const x=localStorage.getItem("wss-network");if(x==="offline"||x==="wifi")return x}catch{}
 return "auto";
}
export async function allowed(){
 if(networkMode()==="offline"||navigator.onLine===false)return false;
 if(networkMode()==="wifi")return await nativeBridge()?.wifi?.().catch(()=>false)??false;
 return true;
}
export async function publicRequest(path:string,signal:AbortSignal){
 if(!await allowed())throw Error("Offline");
 return fetch(origin()+path,{credentials:"omit",referrerPolicy:"no-referrer",signal,redirect:"error"});
}
export async function sha256(bytes:ArrayBuffer){
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
}
export function validCatalogue(value:unknown):value is SkyCatalogue{
 const v=value as SkyCatalogue;
 return !!v&&typeof v.limited==="boolean"&&v.solarLinks!==null&&typeof v.solarLinks==="object"&&Object.values(v.solarLinks).every(p=>typeof p==="string"&&/^\/atlas\/[\w-]+\/[\w-]+$/.test(p))&&Array.isArray(v.fixed)&&v.fixed.length<=240&&v.fixed.every(f=>f&&typeof f.slug==="string"&&/^[a-z0-9-]+$/.test(f.slug)&&typeof f.name==="string"&&f.name.length<250&&Number.isFinite(f.ra)&&f.ra>=0&&f.ra<360&&Number.isFinite(f.dec)&&Math.abs(f.dec)<=90&&/^\/atlas\/[\w-]+\/[\w-]+$/.test(f.href)&&typeof f.constellation==="string"&&typeof f.note==="string"&&["eye","binoculars","telescope"].includes(f.equipment));
}
const key="wss-sky-v18";
export async function syncSky(apply:(c:SkyCatalogue)=>void,force=false){
 let old;
 try{old=JSON.parse(localStorage.getItem(key)??"null");if(!validCatalogue(old?.data))old=null}catch{old=null}
 if(old)apply(withRemoteTargets(old.data));
 if(!force&&old&&Date.now()-old.checked>=0&&Date.now()-old.checked<1800000)return "Zapisany katalog";
 const path="/api/atlas/sky-catalogue";
 const signal=AbortSignal.timeout(10000);
 try{
   if(!await allowed())return "Tryb lokalny";
   if(old){
     const result=await publicRequest(path+"?version=1",signal);
     if(!result.ok)throw Error();
     if((await result.json()).version===old.version){
       try{localStorage.setItem(key,JSON.stringify({...old,checked:Date.now()}))}catch{}
       return "Katalog aktualny";
     }
   }
   const response=await publicRequest(path,signal);
   if(!response.ok)throw Error();
   const bytes=await response.arrayBuffer();
   if(bytes.byteLength>1500000)throw Error();
   const data=JSON.parse(new TextDecoder().decode(bytes));
   if(!validCatalogue(data))throw Error();
   const version=await sha256(bytes);
   apply(withRemoteTargets(data));
   try{localStorage.setItem(key,JSON.stringify({data,version,checked:Date.now()}))}catch{return "Brak miejsca na zapis katalogu"}
   return data.limited?"Katalog częściowy":"Katalog aktualny";
 }catch{return old?"Ostatnia kopia Atlasu":"Katalog lokalny"}
}

const store="wss-photos-v18";
export async function clearPhotos(){await caches.delete(store)}
export async function photoBytes(){
 const cache=await caches.open(store);
 let bytes=0;
 for(const k of await cache.keys())bytes+=Number((await cache.match(k))?.headers.get("X-Size")??0);
 return bytes;
}
export async function photo(id:string,signal:AbortSignal){
 const hash=extra.get(id)?.sha256??(hashes as Record<string,string>)[id];
 const field=extra.get(id)??OPTICAL_FIELDS.find(f=>f.id===id);
 if(!field||!hash)throw Error("Unknown plate");
 const path="/planetarium/photos/"+hash+".jpg";
 const url=origin()+path;
 let cache:Cache|undefined;
 try{
   cache=await caches.open(store);
   const saved=await cache.match(url);
   if(saved){
     const bytes=await saved.arrayBuffer();
     if(await sha256(bytes)===hash)return new Blob([bytes],{type:"image/jpeg"});
     await cache.delete(url);
   }
 }catch{}
 if(!await allowed())throw Error("Offline");
 let bytes:ArrayBuffer;
 try{
   const r=await publicRequest(path,signal);
   if(!r.ok||!r.headers.get("content-type")?.startsWith("image/"))throw Error();
   bytes=await r.arrayBuffer();
 }catch(e){
   if(signal.aborted||extra.has(id)||!await allowed())throw e;
   const r=await fetch(field.download,{signal,credentials:"omit",referrerPolicy:"no-referrer"});
   if(!r.ok)throw Error("Photo unavailable");
   bytes=await r.arrayBuffer();
 }
 if(signal.aborted||bytes.byteLength>25000000||await sha256(bytes)!==hash)throw Error("Invalid plate");
 const blob=new Blob([bytes],{type:"image/jpeg"});
 try{
   if(cache){
     await cache.put(url,new Response(blob,{headers:{"X-Size":String(blob.size)}}));
     let used=await photoBytes();
     for(const k of await cache.keys()){
       if(used<=128*1024*1024)break;
       used-=Number((await cache.match(k))?.headers.get("X-Size")??0);
       await cache.delete(k);
     }
   }
 }catch{}
 return blob;
}
export async function skyFetch(input:RequestInfo|URL,init?:RequestInit){
 const path=String(input);
 const match=/^\/planetarium\/optical\/([a-z0-9-]+)\/(2048|4096)\.webp$/.exec(path);
 if(match){
   const image=await photo(match[1],init?.signal??AbortSignal.timeout(20000));
   const limit=Number(match[2]);
   const bitmap=await createImageBitmap(image);
   try{
     const scale=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
     if(scale===1)return new Response(image);
     const canvas=new OffscreenCanvas(Math.round(bitmap.width*scale),Math.round(bitmap.height*scale));
     canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);
     return new Response(await canvas.convertToBlob({type:"image/jpeg",quality:.96}));
   }finally{bitmap.close()}
 }
 if(path.endsWith("/tiles/index.json"))return new Response(null,{status:404});
 const meta=/^\/planetarium\/optical\/([a-z0-9-]+)\/(512\.webp|wcs\.json|source\.json)$/.exec(path);
 if(meta&&extra.has(meta[1]))return publicRequest(path,init?.signal??AbortSignal.timeout(10000));
 if(path.startsWith("https:")&&!await allowed())throw Error("Offline");
 return fetch(input,init);
}
