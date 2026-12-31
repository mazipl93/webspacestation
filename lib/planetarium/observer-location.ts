import {validObserverZone} from "@/lib/astronomy/observer-time";
import type {SkyPosition} from "@/lib/astronomy/sky-types";

export type ObserverLocation=SkyPosition&{
 id:string;name:string;country?:string;region?:string;zone:string;
 mode:"city"|"coordinates"|"gps";auto?:boolean;deviceZone?:boolean;fixTime?:number
};
export type ObserverLocations={selected:ObserverLocation|null;favorites:ObserverLocation[]};
export type CityRow=[number,string,string,string,string,number,number,string,number];
export type CityManifest={schema:1;count:number;sourceSha256:string;shards:{key:string;count:number;bytes:number;sha256:string}[]};
export const OBSERVER_LOCATION_KEY="wss.observatory.location.v2";
const EMPTY:ObserverLocations={selected:null,favorites:[]};
export function validCoordinates(lat:unknown,lon:unknown):lat is number{
 return typeof lat==="number"&&typeof lon==="number"&&Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
}
function name(v:unknown,limit=180):v is string{
 return typeof v==="string"&&v.trim().length>0&&v.length<=limit&&!/[\u0000-\u001f\u007f]/.test(v);
}
export function parseObserverLocation(v:unknown):ObserverLocation|null{
 if(!v||typeof v!=="object")return null;
 const x=v as Partial<ObserverLocation>;
 if(!name(x.id)||!name(x.name)||!validCoordinates(x.lat,x.lon)||!validObserverZone(x.zone)||!["city","coordinates","gps"].includes(x.mode??""))return null;
 if(x.country!==undefined&&!/^[A-Z]{2}$/.test(x.country))return null;
 if(x.region!==undefined&&!name(x.region))return null;
 return {id:x.id,name:x.name,lat:x.lat!,lon:x.lon!,zone:x.zone,mode:x.mode!,
  ...(x.country?{country:x.country}:{}),...(x.region?{region:x.region}:{}),
  ...(x.mode==="gps"?{auto:x.auto===true,deviceZone:x.deviceZone===true,...(typeof x.fixTime==="number"&&Number.isFinite(x.fixTime)?{fixTime:x.fixTime}:{})}:{})};
}
export function parseObserverLocations(raw:unknown):ObserverLocations{
 if(!raw||typeof raw!=="object")return {...EMPTY,favorites:[]};
 const x=raw as Partial<ObserverLocations>,seen=new Set<string>(),favorites:ObserverLocation[]=[];
 for(const rawPlace of Array.isArray(x.favorites)?x.favorites.slice(0,100):[]){
  const p=parseObserverLocation(rawPlace);
  if(p&&p.mode!=="gps"&&!seen.has(p.id)){seen.add(p.id);favorites.push(p)}
 }
 return {selected:parseObserverLocation(x.selected),favorites};
}
export function loadObserverLocations(storage:Pick<Storage,"getItem">):ObserverLocations{
 try{return parseObserverLocations(JSON.parse(storage.getItem(OBSERVER_LOCATION_KEY)??"null"))}
 catch{return {...EMPTY,favorites:[]}}
}
export function storeObserverLocations(storage:Pick<Storage,"setItem">,state:ObserverLocations):boolean{
 try{storage.setItem(OBSERVER_LOCATION_KEY,JSON.stringify(parseObserverLocations(state)));return true}catch{return false}
}
const special:Record<string,string>={"ł":"l","ø":"o","đ":"d","ß":"ss","æ":"ae","œ":"oe"};
export function normalizeCity(s:string){
 return s.toLowerCase().replace(/[łøđßæœ]/g,x=>special[x]).normalize("NFKD").replace(/\p{M}/gu,"").trim().replace(/\s+/g," ");
}
export function cityBucket(value:string){
 let h=2166136261;
 for(const c of Array.from(normalizeCity(value)).slice(0,2))h=Math.imul(h^c.codePointAt(0)!,16777619)>>>0;
 return (h&255).toString(16).padStart(2,"0")+".json";
}
function parseManifest(raw:unknown,min:number,max:number):CityManifest{
 if(!raw||typeof raw!=="object")throw Error("Invalid city manifest");
 const m=raw as CityManifest;
 if(m.schema!==1||!Number.isInteger(m.count)||m.count<min||m.count>max||! /^[a-f0-9]{64}$/.test(m.sourceSha256)||!Array.isArray(m.shards)||m.shards.length<100||m.shards.length>256)throw Error("Invalid city manifest");
 const keys=new Set<string>();
 for(const s of m.shards){
  if(!s||! /^[a-f0-9]{2}\.json$/.test(s.key)||keys.has(s.key)||!Number.isInteger(s.count)||s.count<1||s.count>50000||!Number.isInteger(s.bytes)||s.bytes<1||s.bytes>2000000||! /^[a-f0-9]{64}$/.test(s.sha256))throw Error("Invalid city shard");
  keys.add(s.key);
 }
 return m;
}
export function parseCityManifest(raw:unknown){return parseManifest(raw,100000,300000)}
export function parseAliasManifest(raw:unknown){return parseManifest(raw,10000,1000000)}
export type CityAlias=[string,number,string,number];
export function parseCityAliases(raw:unknown,expectedCount?:number):CityAlias[]{
 if(!Array.isArray(raw)||raw.length>50000||(expectedCount!==undefined&&raw.length!==expectedCount))throw Error("Invalid aliases");
 const out:CityAlias[]=[];
 for(const a of raw){
  if(!Array.isArray(a)||a.length!==4||!name(a[0],80)||!Number.isSafeInteger(a[1])||a[1]<=0||typeof a[2]!=="string"||! /^[a-f0-9]{2}\.json$/.test(a[2])||!Number.isSafeInteger(a[3])||a[3]<0)throw Error("Invalid city alias");
  out.push(a as CityAlias);
 }
 return out;
}
export function parseCityRows(raw:unknown,expectedCount?:number):CityRow[]{
 if(!Array.isArray(raw)||raw.length>50000||(expectedCount!==undefined&&raw.length!==expectedCount))throw Error("Invalid city rows");
 const ids=new Set<number>(),out:CityRow[]=[];
 for(const r of raw){
  if(!Array.isArray(r)||r.length!==9||!Number.isSafeInteger(r[0])||r[0]<=0||ids.has(r[0])||
    !name(r[1])||!name(r[2])||typeof r[3]!=="string"||! /^[A-Z]{2}$/.test(r[3])||
    (r[4]!==""&&!name(r[4]))||!validCoordinates(r[5],r[6])||typeof r[7]!=="string"||
    ! /^[A-Za-z][A-Za-z0-9_+/-]{0,99}$/.test(r[7])||!Number.isSafeInteger(r[8])||r[8]<0)throw Error("Invalid city row");
  ids.add(r[0]);out.push(r as CityRow);
 }
 return out;
}
export function searchCityRows(rows:CityRow[],query:string,limit=30){
 const q=normalizeCity(query);
 if(!q)return [];
 const exact=(r:CityRow)=>Number(normalizeCity(r[1])===q||normalizeCity(r[2])===q);
 return rows.filter(r=>[r[1],r[2]].some(n=>Array.from(q).length===1?normalizeCity(n)===q:normalizeCity(n).startsWith(q)))
  .sort((a,b)=>exact(b)-exact(a)||b[8]-a[8]||a[0]-b[0]).slice(0,Math.max(1,Math.min(1000,limit)));
}
export function cityLocation(r:CityRow):ObserverLocation|null{
 return parseObserverLocation({id:"geonames:"+r[0],name:r[1],country:r[3],region:r[4]||undefined,lat:r[5],lon:r[6],zone:r[7],mode:"city"});
}
export function coordinateLocation(lat:string,lon:string,zone:string,label="Własne współrzędne"):ObserverLocation|null{
 const a=lat.trim().replace(",","."),b=lon.trim().replace(",",".");
 if(!/^[+-]?\d+(?:\.\d+)?$/.test(a)||! /^[+-]?\d+(?:\.\d+)?$/.test(b))return null;
 const x=Number(a),y=Number(b);
 return parseObserverLocation({id:"coordinates:"+x+","+y+":"+zone,name:label.trim()||"Własne współrzędne",lat:x,lon:y,zone,mode:"coordinates"});
}
export function observerDeviceZone(){
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
 return validObserverZone(zone)?zone:null;
}
type Entry=CityManifest["shards"][number];
async function readManifest(assetUrl:(key:string)=>string,key:string,signal:AbortSignal,aliases=false){
 const response=await fetch(assetUrl(key),{signal});
 if(!response.ok)throw Error("City manifest unavailable");
 const raw=await response.json();
 return aliases?parseAliasManifest(raw):parseCityManifest(raw);
}
async function readShard(assetUrl:(key:string)=>string,prefix:string,entry:Entry,revision:string,signal:AbortSignal){
 const url=assetUrl(prefix+entry.key)+"?v="+revision;
 const response=await fetch(url,{signal,cache:"force-cache"});
 if(!response.ok)throw Error("City shard unavailable");
 const bytes=await response.arrayBuffer();
 if(bytes.byteLength!==entry.bytes)throw Error("City shard size mismatch");
 if(globalThis.crypto?.subtle){
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
  if(hash!==entry.sha256)throw Error("City shard digest mismatch");
 }
 return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
}
export async function fetchCityResults(query:string,assetUrl:(key:string)=>string,signal:AbortSignal,limit=30){
 const q=normalizeCity(query);
 const size=Math.max(1,Math.min(999,Math.floor(limit)||30));
 if(!q)return {count:0,rows:[] as CityRow[],more:false};
 const [manifest,aliases]=await Promise.all([
  readManifest(assetUrl,"locations/manifest.json",signal),
  readManifest(assetUrl,"locations/aliases/manifest.json",signal,true)
 ]);
 if(manifest.sourceSha256!==aliases.sourceSha256)throw Error("City data revisions differ");
 const key=cityBucket(q),revision=manifest.sourceSha256;
 const byKey=new Map(manifest.shards.map(s=>[s.key,s]));
 const aliasEntry=aliases.shards.find(s=>s.key===key);
 const cityEntry=byKey.get(key);
 const [primary,variants]=await Promise.all([
  cityEntry?readShard(assetUrl,"locations/",cityEntry,revision,signal).then(v=>parseCityRows(v,cityEntry.count)):Promise.resolve([] as CityRow[]),
  aliasEntry?readShard(assetUrl,"locations/aliases/",aliasEntry,revision,signal).then(v=>parseCityAliases(v,aliasEntry.count)):Promise.resolve([] as CityAlias[])
 ]);
 type Match={id:number;label?:string;exact:boolean;population:number;key:string;row?:CityRow};
 const matches:Match[]=searchCityRows(primary,q,size+1).map(row=>({id:row[0],exact:[row[1],row[2]].some(n=>normalizeCity(n)===q),population:row[8],key,row}));
 const aliasMatches=variants.filter(a=>{const n=normalizeCity(a[0]);return Array.from(q).length===1?n===q:n.startsWith(q)});
 for(const a of aliasMatches)matches.push({id:a[1],label:a[0],exact:normalizeCity(a[0])===q,population:a[3],key:a[2]});
 matches.sort((a,b)=>Number(b.exact)-Number(a.exact)||b.population-a.population||a.id-b.id||Number(!!a.label)-Number(!!b.label));
 const seen=new Set<number>(),selected:Match[]=[];
 for(const m of matches){if(seen.has(m.id))continue;seen.add(m.id);selected.push(m);if(selected.length>size)break}
 const more=selected.length>size;
 if(more)selected.pop();
 const rowsByKey=new Map<string,Map<number,CityRow>>([[key,new Map(primary.map(r=>[r[0],r]))]]);
 const missing=[...new Set(selected.filter(m=>!m.row&&!rowsByKey.has(m.key)).map(m=>m.key))];
 // Bounded parallel reads: do not request an entire world catalogue for one query.
 for(let i=0;i<missing.length;i+=4)await Promise.all(missing.slice(i,i+4).map(async k=>{
  const e=byKey.get(k);if(!e)throw Error("Alias points to missing shard");
  const rows=parseCityRows(await readShard(assetUrl,"locations/",e,revision,signal),e.count);
  rowsByKey.set(k,new Map(rows.map(r=>[r[0],r])));
 }));
 const rows=selected.map(m=>{
  const row=m.row??rowsByKey.get(m.key)?.get(m.id);
  if(!row||row[8]!==m.population)throw Error("Alias points to missing or changed city");
  return m.label?[row[0],m.label,row[2],row[3],row[4],row[5],row[6],row[7],row[8]] as CityRow:row;
 });
 return {count:manifest.count,rows,more};
}
