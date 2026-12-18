import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {cityBucket,cityLocation,coordinateLocation,fetchCityResults,loadObserverLocations,storeObserverLocations,parseObserverLocations,parseCityManifest,parseAliasManifest,parseCityRows,parseCityAliases,normalizeCity,OBSERVER_LOCATION_KEY,type ObserverLocation} from "./observer-location";
import {observerClock} from "../astronomy/observer-time";
import {planetariumPath} from "./model";
import {EMPTY_CATALOGUE} from "../astronomy/sky-engine";
const root="public/planetarium/locations/";
const read=(key:string)=>readFileSync(root+key);
const json=(key:string)=>JSON.parse(read(key).toString("utf8"));
const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
test("all bundled GeoNames shards and every indexed alias match the pinned snapshot",()=>{
 const m=parseCityManifest(json("manifest.json")),a=parseAliasManifest(json("aliases/manifest.json"));
 assert.equal(m.sourceSha256,a.sourceSha256);
 const ids=new Map<number,{key:string;population:number;country:string}>();
 for(const e of m.shards){
  const b=read(e.key);assert.equal(b.length,e.bytes);assert.equal(sha(b),e.sha256);
  for(const row of parseCityRows(JSON.parse(b.toString("utf8")),e.count)){
   assert.ok(cityBucket(row[1])===e.key||cityBucket(row[2])===e.key);
   const canonical=cityBucket(row[1]);
   if(canonical===e.key){assert.ok(!ids.has(row[0]));ids.set(row[0],{key:canonical,population:row[8],country:row[3]})}
  }
 }
 assert.equal(ids.size,m.count);
 assert.ok([...ids.values()].filter(x=>x.country==="PL").length>=3000);
 assert.ok(new Set([...ids.values()].map(x=>x.country)).size>=200);
 let count=0;
 for(const e of a.shards){
  const b=read("aliases/"+e.key);assert.equal(b.length,e.bytes);assert.equal(sha(b),e.sha256);
  for(const row of parseCityAliases(JSON.parse(b.toString("utf8")),e.count)){
   assert.equal(cityBucket(row[0]),e.key);
   const target=ids.get(row[1]);assert.ok(target);assert.equal(target.key,row[2]);assert.equal(target.population,row[3]);count++;
  }
 }
 assert.equal(count,a.count);
});
test("local search finds Polish names, diacritics, duplicate names and the southern hemisphere",async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async input=>{
  const u=new URL(String(input));
  assert.equal(u.host,"offline.test");
  assert.ok(/^\/planetarium\/locations\/(?:aliases\/)?(?:manifest|[a-f0-9]{2})\.json$/.test(u.pathname));
  return new Response(readFileSync("public"+u.pathname,"utf8"),{headers:{"Content-Type":"application/json"}});
 };
 try{
  const lookup=(q:string)=>fetchCityResults(q,k=>"https://offline.test/planetarium/"+k,new AbortController().signal);
  const warsaw=(await lookup("Warszawa")).rows.find(r=>r[0]===756135)!;
  assert.ok(warsaw);assert.equal(warsaw[1],"Warszawa");assert.equal(warsaw[7],"Europe/Warsaw");
  const gdansk=(await lookup("Gdansk")).rows.find(r=>r[0]===3099434)!;
  assert.equal(gdansk[1],"Gdańsk");
  assert.ok((await lookup("Żukowo")).rows.some(r=>r[3]==="PL"&&r[4]==="Pomerania"));
  const london=(await lookup("London")).rows;
  assert.ok(london.some(r=>r[3]==="GB"&&r[7]==="Europe/London"));
  assert.ok(london.some(r=>r[3]==="CA"&&r[7]==="America/Toronto"));
  const sydney=(await lookup("Sydney")).rows.find(r=>r[3]==="AU")!;
  assert.ok(sydney[5]<0);assert.equal(cityLocation(sydney)?.zone,"Australia/Sydney");
 }finally{globalThis.fetch=original}
});
test("first run does not inherit the previous automatic Gdansk default",()=>{
 const storage=new Map<string,string>([["wss.observatory.profile.v1",JSON.stringify({city:"Gdańsk"})]]);
 const adapter={getItem:(k:string)=>storage.get(k)??null,setItem:(k:string,v:string)=>{storage.set(k,v)}};
 assert.deepEqual(loadObserverLocations(adapter),{selected:null,favorites:[]});
 const p=coordinateLocation("-33,86","151.21","Australia/Sydney","South")!;
 assert.ok(p);assert.ok(storeObserverLocations(adapter,{selected:p,favorites:[p,p]}));
 assert.deepEqual(loadObserverLocations(adapter),{selected:p,favorites:[p]});
 storage.set(OBSERVER_LOCATION_KEY,JSON.stringify({selected:{...p,lat:200},favorites:[{...p,zone:"Invalid/Zone"}]}));
 assert.deepEqual(loadObserverLocations(adapter),{selected:null,favorites:[]});
 assert.equal(coordinateLocation("","10","UTC"),null);
 assert.equal(coordinateLocation("1","181","UTC"),null);
 assert.equal(coordinateLocation("1","10",""),null);
});
test("explicit GPS mode and auto consent are not inherited from a city",()=>{
 const base:ObserverLocation={id:"device:gps",name:"GPS",lat:-33.86,lon:151.21,zone:"Australia/Sydney",mode:"gps",auto:true,deviceZone:true,fixTime:123};
 const data=parseObserverLocations({selected:base,favorites:[base]});
 assert.deepEqual(data.selected,base);assert.equal(data.favorites.length,0);
 const city=parseObserverLocations({selected:{...base,mode:"city",id:"geonames:1"}});
 assert.equal(city.selected?.auto,undefined);assert.equal(city.selected?.deviceZone,undefined);
});
test("observation path samples use local noon across a southern DST transition",()=>{
 const loc={lat:-33.86785,lon:151.20732},zone="Australia/Sydney";
 const path=planetariumPath("slonce","2026-10-03",loc,EMPTY_CATALOGUE,zone);
 assert.ok(path.length>80);
 assert.equal(observerClock(path[0].time,zone),"12:00:00");
 assert.equal(observerClock(path.at(-1)!.time,zone),"12:00:00");
 assert.equal(path.at(-1)!.time-path[0].time,23*3600000);
 for(const p of path){assert.ok(Number.isFinite(p.alt)&&Math.abs(p.alt)<=90&&Number.isFinite(p.az))}
});
