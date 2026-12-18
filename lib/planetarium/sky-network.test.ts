import {test} from "node:test";
import assert from "node:assert/strict";
import {parseRows,orbitObjects} from "./sky-orbits";
import {validCatalogue} from "./sky-network";
const iss={name:"ISS",line1:"1 25544U 98067A   26345.90453227  .00007782  00000+0  14493-3 0  9999",line2:"2 25544  51.6308 140.5419 0007170 119.4032 240.7674 15.49842334599303"};
test("ISS moves locally and expires for simulated and actual time",()=>{
 const rows=parseRows([iss],false),t=Date.UTC(2026,11,12),loc={lat:54,lon:18};
 const first=orbitObjects(rows,t,loc,t)[0],next=orbitObjects(rows,t+60000,loc,t)[0];
 assert.equal(first.id,"iss");assert.ok(Math.abs(first.alt)<=90&&first.az>=0&&first.az<360);assert.notEqual(first.alt,next.alt);
 assert.deepEqual(orbitObjects(rows,t+4*864e5,loc,t),[]);
 assert.deepEqual(orbitObjects(rows,t,loc,t+4*864e5),[]);
});
test("reject damaged TLE and group mismatch",()=>{
 assert.deepEqual(parseRows([{...iss,line1:iss.line1.slice(0,-1)+"0"}],false),[]);
 assert.deepEqual(parseRows([iss],true),[]);
});
test("reject malformed remote catalogue and offsite links",()=>{
 assert.equal(validCatalogue({limited:false,solarLinks:{},fixed:[]}),true);
 assert.equal(validCatalogue({limited:false,solarLinks:{mars:"//evil"},fixed:[]}),false);
 assert.equal(validCatalogue({limited:false,solarLinks:{},fixed:[{}]}),false);
});

import {mergeLibrary,withRemoteTargets} from "./sky-network";
import {OPTICAL_FIELDS} from "./optical-geometry";
test("a new calibrated NGC plate synchronizes without a local ID or an Atlas link",()=>{
 const sample=OPTICAL_FIELDS.find(f=>f.id==="ngc6302")!;
 const field={...sample,id:"ngc9999",name:"NGC 9999",sha256:"a".repeat(64),calibration:"avm",tiled:false};
 const data={fixed:[],solarLinks:{},limited:false,plates:{schema:1,revision:"d".repeat(64),fields:[field]}};
 const merged=withRemoteTargets(data);
 assert.equal(merged.fixed[0].slug,"ngc9999");
 assert.equal(merged.fixed[0].ra,sample.target!.ra);
 assert.equal(mergeLibrary({schema:1,revision:"b".repeat(64),fields:[]},merged).fields.length,1);
 assert.equal(data.fixed.length,0);
 assert.equal(withRemoteTargets({...data,plates:{...data.plates,fields:[{...field,target:{ra:420,dec:10}}]}}).fixed.length,0);
});

import {createHash} from "node:crypto";
import {syncSky} from "./sky-network";
import {planetariumAt} from "./model";
import {fieldNote} from "./field-notes";
import {atlasCardUrl} from "./atlas-link";
import type {SkyCatalogue} from "../astronomy/sky-types";
test("catalogue sync accepts edited existing object, but retains last good catalogue on a revision race",async()=>{
 const plates={schema:1,revision:"a".repeat(64),fields:[]};
 const fixed={slug:"m31",name:"Andromeda",category:"galaktyki",href:"/atlas/galaktyki/m31",ra:10.6847,dec:41.2688,constellation:"Andromeda",equipment:"binoculars" as const,note:"Pierwszy opis",source:"https://simbad.cds.unistra.fr/"};
 const oldData={fixed:[fixed],limited:false,solarLinks:{},plates};
 const digest=(s:string)=>createHash("sha256").update(s).digest("hex");
 const oldVersion=digest(JSON.stringify(oldData));
 const store=new Map([["wss-sky-v21",JSON.stringify({data:oldData,version:oldVersion,checked:0})]]);
 const globals={localStorage:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)},caches:undefined,navigator:{onLine:true},wssNative:undefined};
 const descriptors=new Map<string,PropertyDescriptor|undefined>();
 for(const [key,value] of Object.entries(globals)){
  descriptors.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
  Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
 }
 const originalFetch=globalThis.fetch;
 try{
  const fresh={...oldData,fixed:[{...fixed,note:"Nowy opis",noteEn:"Updated description"}]};
  let body=JSON.stringify(fresh),version=digest(body),requests=0;
  globalThis.fetch=async input=>{
   const url=new URL(String(input),"https://example.test");
   assert.equal(url.pathname,"/api/atlas/sky-catalogue");
   assert.equal(url.searchParams.get("v"),"23");
   requests++;
   return url.searchParams.has("version")?Response.json({version}):new Response(body,{headers:{"Content-Type":"application/json"}});
  };
  const applied:SkyCatalogue[]=[];
  assert.equal(await syncSky(c=>applied.push(c),true),"Katalog aktualny");
  assert.equal(requests,2);assert.equal(applied.length,2);
  const object=planetariumAt(new Date("2026-12-15T00:00:00Z"),{lat:-33.86,lon:151.21},applied.at(-1)!).objects.find(o=>o.id==="m31")!;
  assert.ok(object);assert.equal(fieldNote(object),"Nowy opis");assert.equal(fieldNote(object,undefined,"en"),"Updated description");
  assert.equal(atlasCardUrl(object,{}),"https://webspacestation.pl/atlas/galaktyki/m31");
  const saved=store.get("wss-sky-v21");
  version=digest("new revision");body=JSON.stringify({...fresh,fixed:[{...fixed,note:"Different revision"}]});
  applied.length=0;
  assert.equal(await syncSky(c=>applied.push(c),true),"Katalog się zmienił. Sprawdź ponownie.");
  assert.equal(applied.length,1);assert.equal(applied[0].fixed[0].note,"Nowy opis");
  assert.equal(store.get("wss-sky-v21"),saved);
  assert.equal(validCatalogue({...fresh,fixed:[{...fixed,noteEn:42}]}),false);
 }finally{
  globalThis.fetch=originalFetch;
  for(const [key,d] of descriptors){if(d)Object.defineProperty(globalThis,key,d);else Reflect.deleteProperty(globalThis,key)}
 }
});

test("remote field descriptions keep metadata separate from user-facing text in both languages",async()=>{
 const additions=(await import("../../data/planetarium/sky-additions.json")).default;
 const plates={schema:1,revision:"a".repeat(64),fields:OPTICAL_FIELDS.map(f=>({...f,sha256:"a".repeat(64),calibration:"avm",tiled:false}))};
 const catalogue={limited:false,solarLinks:{},fixed:[],plates,additions};
 const rows=withRemoteTargets(catalogue).fixed.filter(o=>additions.some(a=>a.id===o.slug));
 assert.equal(rows.length,additions.length);
 for(const row of rows){
  assert.doesNotMatch(row.note+" "+row.noteEn,/OpenNGC|Kadr Hubble|may cover only/);
  assert.ok(row.source.includes("OpenNGC"));
 }
 assert.match(rows.find(o=>o.slug==="ngc6369")!.note,/pierścień/);
});
