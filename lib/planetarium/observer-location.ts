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
export function parseCityManifest(raw:unknown):CityManifest{
 if(!raw||typeof raw!=="object")throw Error("Invalid city manifest");
 const m=raw as CityManifest;
 if(m.schema!==1||!Number.isInteger(m.count)||m.count<100000||m.count>300000||! /^[a-f0-9]{64}$/.test(m.sourceSha256)||!Array.isArray(m.shards)||m.shards.length<100||m.shards.length>256)throw Error("Invalid city manifest");
 const keys=new Set<string>();
 for(const s of m.shards){
  if(!s||! /^[a-f0-9]{2}\.json$/.test(s.key)||keys.has(s.key)||!Number.isInteger(s.count)||s.count<1||s.count>50000||!Number.isInteger(s.bytes)||s.bytes<1||s.bytes>2000000||! /^[a-f0-9]{64}$/.test(s.sha256))throw Error("Invalid city shard");
  keys.add(s.key);
 }
 return m;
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
  .sort((a,b)=>exact(b)-exact(a)||b[8]-a[8]||a[0]-b[0]).slice(0,Math.max(1,Math.min(100,limit)));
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
export async function fetchCityResults(query:string,assetUrl:(key:string)=>string,signal:AbortSignal){
 const q=normalizeCity(query);
 if(!q)return {count:0,rows:[] as CityRow[]};
 const response=await fetch(assetUrl("locations/manifest.json"),{signal});
 if(!response.ok)throw Error("City manifest unavailable");
 const m=parseCityManifest(await response.json()),shard=m.shards.find(s=>s.key===cityBucket(q));
 if(!shard)return {count:m.count,rows:[] as CityRow[]};
 const part=await fetch(assetUrl("locations/"+shard.key),{signal});
 if(!part.ok)throw Error("City shard unavailable");
 const bytes=await part.arrayBuffer();
 if(bytes.byteLength!==shard.bytes)throw Error("City shard size mismatch");
 if(globalThis.crypto?.subtle){
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
  if(hash!==shard.sha256)throw Error("City shard digest mismatch");
 }
 return {count:m.count,rows:searchCityRows(parseCityRows(JSON.parse(new TextDecoder().decode(bytes)),shard.count),q)};
}
