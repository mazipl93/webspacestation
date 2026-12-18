import baseline from "./sky-baseline.json";
import {nativeBridge} from "./engine/native-bridge";
import hashes from "@/data/planetarium/plate-hashes.json";
import {OPTICAL_FIELDS} from "./optical-geometry";
import type {SkyCatalogue} from "@/lib/astronomy/sky-types";

import {parseLibrary,type OpticalLibrary,type LibraryField} from "./engine/library";
import {appendNgc} from "./messier";
function describeField(id:string,type:string,size:number|undefined,language:"pl"|"en"){
 const pl=language==="pl";
 // https://science.nasa.gov/missions/hubble/an-old-star-gives-up-the-ghost/
 if(id==="ngc6369")return pl
  ?"Mgławica planetarna w Wężowniku. Jasny pierścień tworzy gaz odrzucony przez umierającą gwiazdę. Jej gorące jądro oświetla go od środka."
  :"A planetary nebula in Ophiuchus. Its bright ring is gas shed by a dying star and illuminated by the hot stellar core at its centre.";
 if(!size||!Number.isFinite(size)||size<=0)return type+".";
 const angularSize=(size<1?size*60:size).toLocaleString(pl?"pl-PL":"en-US",{maximumFractionDigits:2})+(size<1?"″":"′");
 return type+(pl?" o rozmiarze kątowym około ":" spanning about ")+angularSize+".";
}
// Keep supplementary targets outside the CMS row limit and never cache them twice.
export function withRemoteTargets(c:SkyCatalogue&{plates?:unknown}){
 const remote=parseLibrary((c as SkyCatalogue&{plates?:unknown}).plates);
 if(!remote)return c;
 const fixed=[...c.fixed];
 appendNgc(fixed,remote.fields.filter(f=>!Object.hasOwn(hashes,f.id)&&!f.tiled&&f.calibration!=="approximate"));
 const additions=(c as typeof c&{additions?:unknown}).additions;
 const ids=new Set(fixed.map(f=>f.slug.replace(/^ngc-/,"ngc")));
 const types:Record<string,string>={G:"Galaktyka",PN:"Mgławica planetarna",HII:"Obszar zjonizowanego wodoru",GCl:"Gromada kulista",OCl:"Gromada otwarta",SNR:"Pozostałość po supernowej",RfN:"Mgławica refleksyjna",EmN:"Mgławica emisyjna","Cl+N":"Gromada z mgławicą",GPair:"Para galaktyk",Neb:"Mgławica"};
 const typesEn:Record<string,string>={G:"Galaxy",PN:"Planetary nebula",HII:"Ionised hydrogen region",GCl:"Globular cluster",OCl:"Open cluster",SNR:"Supernova remnant",RfN:"Reflection nebula",EmN:"Emission nebula","Cl+N":"Cluster with nebula",GPair:"Galaxy pair",Neb:"Nebula"};
 if(Array.isArray(additions))for(const item of additions.slice(0,2000)){
  try{
   const {id,target,kind}=item;
   if(typeof id!=="string"||!/^ngc[1-9]\d{0,4}$/.test(id)||ids.has(id)||Object.hasOwn(hashes,id)||!Number.isFinite(target.ra)||target.ra<0||target.ra>=360||!Number.isFinite(target.dec)||Math.abs(target.dec)>90)continue;
   const plate=checkAvm(item.plate);
   avmTarget(plate,target.ra,target.dec);
   const name="NGC "+id.slice(3);
   const row={slug:id,name,category:"deep",href:"",ra:target.ra,dec:target.dec,constellation:"",equipment:"telescope" as const,source:"https://github.com/mattiaverga/OpenNGC",note:describeField(id,Object.hasOwn(types,kind)?types[kind]:"Obiekt głębokiego nieba",target.size,"pl"),noteEn:describeField(id,Object.hasOwn(typesEn,kind)?typesEn[kind]:"Deep-sky object",target.size,"en"),angularSize:Number.isFinite(target.size)?String(target.size):undefined,magnitude:Number.isFinite(target.mag)?target.mag:undefined,plate};
   fixed.push(row);ids.add(id);
  }catch{continue}
 }
 return {...c,fixed};
}
import {type Avm,checkAvm,avmTarget,avmGrid,hubbleUrl} from "./avm";
const calibrated=new Map<string,Avm>();
const extra=new Map<string,LibraryField>();
export function mergeLibrary(base:OpticalLibrary,catalogue:SkyCatalogue):OpticalLibrary{
 const remote=parseLibrary((catalogue as SkyCatalogue&{plates?:unknown}).plates);
 extra.clear();calibrated.clear();
 if(!remote)return base;
 for(const f of remote.fields){
  if((hashes as Record<string,string>)[f.id]===f.sha256||f.calibration==="approximate"||f.tiled)continue;
  if(!Object.hasOwn(hashes,f.id)&&!/^m[0-9]+$/.test(f.id)&&!catalogue.fixed.some(o=>o.slug===f.id))continue;
  extra.set(f.id,f);
 }
 for(const row of catalogue.fixed){
  if(!("plate" in row)||!row.plate)continue;
  try{
   const a=checkAvm(row.plate);
   avmTarget(a,row.ra,row.dec);
   const id=row.slug.replace(/^ngc-([0-9]+)$/,"ngc$1").replace(/^messier-([0-9]+)$/,"m$1");
   const bundled=base.fields.find(f=>f.asset===a.asset);
   if(bundled&&bundled.id!==id)continue;
   calibrated.set(id,a);
   extra.set(id,{id,asset:a.asset,name:row.name,ra:a.ra,dec:a.dec,width:-a.sx*a.w,height:a.sy*a.h,northRight:a.rot,source:"https://esahubble.org/images/"+a.asset+"/",download:hubbleUrl(a.asset),license:"CC BY 4.0",credit:a.credit,sha256:a.sha256,calibration:"avm",tiled:false});
  }catch{continue}
 }
 const revision=remote.revision+[...calibrated].map(([id,a])=>id+a.sha256).join("");
 return extra.size?{schema:1,revision,fields:[...base.fields.filter(f=>!extra.has(f.id)),...extra.values()]}:base;
}
export function preview(id:string){
 const a=calibrated.get(id);if(a)return hubbleUrl(a.asset,true);
 return (extra.has(id)?origin():"")+"/planetarium/optical/"+id+"/512.webp"+(extra.has(id)?"?v="+extra.get(id)!.sha256:"");
}
export const portal="https://webspacestation.pl";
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
 return fetch(origin()+path,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal,redirect:"error"});
}
export async function sha256(bytes:ArrayBuffer){
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
}
export function validCatalogue(value:unknown):value is SkyCatalogue{
 const v=value as SkyCatalogue;
 return !!v&&typeof v.limited==="boolean"&&v.solarLinks!==null&&typeof v.solarLinks==="object"&&Object.values(v.solarLinks).every(p=>typeof p==="string"&&/^\/atlas\/[\w-]+\/[\w-]+$/.test(p))&&Array.isArray(v.fixed)&&v.fixed.length<=12000&&v.fixed.every(f=>f&&typeof f.slug==="string"&&/^[a-z0-9-]+$/.test(f.slug)&&typeof f.name==="string"&&f.name.length<250&&Number.isFinite(f.ra)&&f.ra>=0&&f.ra<360&&Number.isFinite(f.dec)&&Math.abs(f.dec)<=90&&/^\/atlas\/[\w-]+\/[\w-]+$/.test(f.href)&&typeof f.constellation==="string"&&typeof f.note==="string"&&(f.noteEn===undefined||(typeof f.noteEn==="string"&&f.noteEn.length<=10000))&&["eye","binoculars","telescope"].includes(f.equipment));
}
export let offerDetails={bytes:0,photos:0};
const key="wss-sky-v21";
let inFlight:Promise<string>|null=null;
const subscribers=new Set<(c:SkyCatalogue)=>void>();
let snapshot:SkyCatalogue|undefined;
function broadcast(c:SkyCatalogue){snapshot=c;for(const listener of subscribers)listener(c)}
async function saved(){
 try{const item=await (await caches.open(key)).match("/catalogue-v21");if(item)return await item.json()}catch{}
 return JSON.parse(localStorage.getItem(key)??"null");
}
async function save(value:unknown){
 const text=JSON.stringify(value);
 try{await (await caches.open(key)).put("/catalogue-v21",new Response(text));return}catch{}
 localStorage.setItem(key,text);
}
export async function syncSky(apply:(c:SkyCatalogue)=>void,force=false,approved=""){
 subscribers.add(apply);
 if(!inFlight){
  snapshot=undefined;
  inFlight=runSync(broadcast,force,approved).finally(()=>{inFlight=null;snapshot=undefined;subscribers.clear()});
 }else if(snapshot)apply(snapshot);
 return inFlight;
}
async function runSync(apply:(c:SkyCatalogue)=>void,force=false,approved=""){
 let old;
 try{old=await saved();if(!validCatalogue(old?.data))old=null}catch{old=null}
 if(!old&&validCatalogue(baseline.data))old={...baseline,checked:0};
 if(old)apply(withRemoteTargets(old.data));
 if(!force&&old&&Date.now()-old.checked>=0&&Date.now()-old.checked<1800000)return "Zapisany katalog";
 const path="/api/atlas/sky-catalogue?v=23";
 const signal=AbortSignal.timeout(10000);
 let announcedRevision:string|undefined;
 try{
   if(!await allowed())return "Tryb lokalny";
   if(old){
     const result=await publicRequest(path+"&version=1",signal);
     if(!result.ok)throw Error();
     const meta=await result.json();
     const revision=meta.version;
     if(typeof revision!=="string"||!/^[a-f0-9]{64}$/.test(revision))throw Error("Invalid revision");
     announcedRevision=revision;
     if(revision===old.version){
       try{await save({...old,checked:Date.now()})}catch{}
       return "Katalog aktualny";
     }
     if(nativeBridge()&&approved!==revision){
       // The version response is only a digest. It may signal edits as well as additions.
       if(!force&&old.later===revision&&Date.now()<old.until)return "Aktualizacja odłożona";
       offerDetails={bytes:Number(meta.bytes)||0,photos:Math.max(0,(Number(meta.photos)||0)-(old.data.additions?.length??0))};
       window.dispatchEvent(new CustomEvent("wss-catalogue-offer",{detail:revision}));
       return "Dostępna aktualizacja katalogu";
     }
   }
   const response=await publicRequest(path,signal);
   if(!response.ok)throw Error();
   const bytes=await response.arrayBuffer();
   if(bytes.byteLength>1500000)throw Error();
   const data=JSON.parse(new TextDecoder().decode(bytes));
   if(!validCatalogue(data)||!parseLibrary((data as SkyCatalogue&{plates?:unknown}).plates))throw Error();
   const version=await sha256(bytes);
   if(announcedRevision&&version!==announcedRevision)return "Katalog się zmienił. Sprawdź ponownie.";
   if(nativeBridge()&&version!==approved)return "Katalog się zmienił. Sprawdź ponownie.";
   for(let page=1;data.limited&&page<50;page++){
    const r=await publicRequest(path+"&page="+page,AbortSignal.timeout(12000));
    if(!r.ok)throw Error();
    const part=await r.json();
    if(!validCatalogue(part)||part.fixed.length>240)throw Error("Invalid page");
    data.fixed.push(...part.fixed);
    Object.assign(data.solarLinks,part.solarLinks);
    data.limited=part.limited;
   }
   if(new Set(data.fixed.map(f=>f.slug)).size!==data.fixed.length)throw Error("Page overlap");
   if(data.limited)throw Error("Incomplete");
   apply(withRemoteTargets(data));
   try{await save({data,version,checked:Date.now()})}catch{return "Brak miejsca na zapis katalogu"}
   return data.limited?"Katalog częściowy":"Katalog aktualny";
 }catch{return old?"Ostatnia kopia Atlasu":"Katalog lokalny"}
}

export async function deferCatalogue(revision:string){
 const old=await saved().catch(()=>null);
 const base=validCatalogue(old?.data)?old:{...baseline,checked:0};
 await save({...base,later:revision,until:Date.now()+86400000});
}
const store="wss-photos-v18";
export function photoLimit(){
 try{const n=localStorage.getItem("wss-photo-limit");if(n!==null&&["0","32","64","128","256"].includes(n))return Number(n)}catch{}
 return 128;
}
let pending=Promise.resolve(),generation=0;
function serial(work:()=>Promise<void>){const op=pending.then(work);pending=op.catch(()=>{});return op}
export function clearPhotos(){generation++;return serial(async()=>{await caches.delete(store)})}
export function setPhotoLimit(mib:number){
 if(![0,32,64,128,256].includes(mib))throw Error("Limit");
 localStorage.setItem("wss-photo-limit",String(mib));
 return serial(async()=>{await trim(await caches.open(store),0)});
}
async function trim(cache:Cache,incoming:number){
 const limit=photoLimit()*1048576;
 const keys=await cache.keys();
 let used=incoming;
 for(const k of [...keys].reverse()){
   const hit=await cache.match(k);
   const size=Number(hit?.headers.get("X-Size"));
   if(!size||used+size>limit)await cache.delete(k);
   else used+=size;
 }
}
export async function photoBytes(){
 const cache=await caches.open(store);
 let bytes=0;
 for(const k of await cache.keys())bytes+=Number((await cache.match(k))?.headers.get("X-Size")??0);
 return bytes;
}
export async function photo(id:string,signal:AbortSignal){
 const epoch=generation;
 const hash=extra.get(id)?.sha256??(hashes as Record<string,string>)[id];
 const field=extra.get(id)??OPTICAL_FIELDS.find(f=>f.id===id);
 if(!field||!hash)throw Error("Unknown plate");
 const path="/planetarium/photos/"+hash+".jpg";
 const url=origin()+path;
 let cache:Cache|undefined;
 try{
   cache=await caches.open(store);
   const saved=await cache.match(url);
   if(saved&&photoLimit()>0){
     const bytes=await saved.arrayBuffer();
     if(await sha256(bytes)===hash)return new Blob([bytes],{type:"image/jpeg"});
     await cache.delete(url);
   }
 }catch{}
 if(!await allowed())throw Error("Offline");
 let bytes:ArrayBuffer;
 try{
   const r=calibrated.has(id)?await fetch(hubbleUrl(field.asset),{signal,cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"}):await publicRequest(path,signal);
   if(!r.ok||!r.headers.get("content-type")?.startsWith("image/"))throw Error();
   bytes=await r.arrayBuffer();
 }catch(e){
   if(signal.aborted||extra.has(id)||!await allowed())throw e;
   const r=await fetch(field.download,{signal,cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
   if(!r.ok)throw Error("Photo unavailable");
   bytes=await r.arrayBuffer();
 }
 if(signal.aborted||bytes.byteLength>25000000||await sha256(bytes)!==hash)throw Error("Invalid plate");
 const blob=new Blob([bytes],{type:"image/jpeg"});
 try{
   if(cache)await serial(async()=>{
    if(epoch!==generation||blob.size>photoLimit()*1048576)return;
    const c=await caches.open(store);
    await trim(c,blob.size);
    await c.put(url,new Response(blob,{headers:{"X-Size":String(blob.size)}}));
   });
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
 if(meta&&calibrated.has(meta[1])){
   const a=calibrated.get(meta[1])!;
   if(meta[2]==="wcs.json")return Response.json(avmGrid(a));
   if(meta[2]==="source.json")return Response.json(extra.get(meta[1]));
   if(!await allowed())throw Error("Offline");
   return fetch(hubbleUrl(a.asset,true),{signal:init?.signal,cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"});
 }
 if(meta&&extra.has(meta[1]))return publicRequest(path+"?v="+extra.get(meta[1])!.sha256,init?.signal??AbortSignal.timeout(10000));
 if(path.startsWith("https:")&&!await allowed())throw Error("Offline");
 return fetch(input,init);
}
