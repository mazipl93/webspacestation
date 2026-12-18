import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Body,Equator,Horizon,Observer} from "astronomy-engine";
import {loadTables,outerIds} from "../outer-moons";
import {angularDistance,alpacaMount,targetBlock,type MountContext,type MountState} from "./core.mjs";
import {axisError,mountHorizontal,projectMount,simulatorDateFrame,solarMountTarget} from "./sky";

const at=Date.parse("2026-12-17T18:40:00Z");
const c:MountContext={lat:54.352,lon:18.646,time:at,speed:1,target:null,sunAlt:-30,sunAz:0};
const eq={ra:5.27815,dec:45.998},d=simulatorDateFrame(eq.ra,eq.dec,at);
const pos=mountHorizontal(eq.ra,eq.dec,c);
const s:MountState={mode:"alpaca-sim",frame:1,ra:d.raDate,dec:d.decDate,at,lat:c.lat,lon:c.lon,...pos,name:"Simulator",tracking:true,slewing:false,parked:false,control:true,canTrack:true,canSlew:true,canPark:true,canUnpark:true};
const dist=(a:typeof pos,b:typeof pos)=>angularDistance(a.az,a.alt,b.az,b.alt)*3600;
test("Capella: stale horizontal point drifts 13 arcsec, both tracked frames preserve a real offset",()=>{
 const time=at+1250,next={...c,time},actual=mountHorizontal(eq.ra,eq.dec,next);
 const expected=15.04107*1.25*Math.cos(d.decDate*Math.PI/180);
 assert.ok(Math.abs(dist(pos,actual)-expected)<.01);
 console.log("Frozen Az/Alt drift (arcsec)",dist(pos,actual));
 for(const sample of [s,{...s,frame:2,...eq}]){
  const target={name:"offset",...eq,...d,...pos,dec:eq.dec+.002};
  assert.ok(dist(projectMount(sample,{...next,target},time)!,actual)<.00001);
  assert.ok(Math.abs(axisError(sample,target,c)!-7.2)<.00001);
 }
});
test("invalid time, stale, wrong site, unknown axes and movement",()=>{
 for(const bad of [{speed:0},{time:at-120000},{lon:-18.646}])assert.equal(projectMount(s,{...c,...bad},at),null);
 assert.equal(projectMount(s,c,at+3001),null);
 for(const flags of [{tracking:false},{slewing:true},{parked:true},{frame:3},{rate:1}]){
  const raw={...s,...flags};assert.equal(projectMount(raw,c,at),raw);
 }
});
test("seven planets and topocentric Moon match independent Horizon path",()=>{
 const obs=new Observer(c.lat,c.lon,0),date=new Date(at);
 for(const [id,b] of Object.entries({merkury:Body.Mercury,wenus:Body.Venus,mars:Body.Mars,jowisz:Body.Jupiter,saturn:Body.Saturn,uran:Body.Uranus,neptun:Body.Neptune,ksiezyc:Body.Moon})){
  const p=solarMountTarget(id,id,c)!,q=Equator(b,date,obs,true,true),h=Horizon(date,obs,q.ra,q.dec);
  assert.ok(dist(p,{az:h.azimuth,alt:h.altitude})<.00001,id);
 }
 const moon=solarMountTarget("ksiezyc","Moon",c)!,other=solarMountTarget("ksiezyc","Moon",{...c,lat:-54})!;
 assert.ok(angularDistance(moon.ra*15,moon.dec,other.ra*15,other.dec)>.5);
 for(const id of ["slonce","iss","toString","unknown"])assert.equal(solarMountTarget(id,id,c),null);
 assert.equal(targetBlock({...c,target:{...moon,movingId:"slonce"}},s,at),"target");
});
test("planetary moons require actual ephemeris and do not reuse Jupiter",()=>{
 const j=solarMountTarget("jowisz","Jupiter",c)!;
 for(const id of ["io","europa","ganimedes","kallisto"]){
  const p=Array.from({length:6},(_,i)=>solarMountTarget(id,id,{...c,time:at+i*3600000})).find(Boolean)!;
  assert.ok(p&&dist(p,mountHorizontal(j.ra,j.dec,{...c,time:at}))>1);
 }
 const bytes=readFileSync("public/observatory-moons/2026-12.bin");
 loadTables(Uint8Array.from(bytes).buffer);
 for(const id of outerIds){
  assert.ok(solarMountTarget(id,id,c));
  assert.equal(solarMountTarget(id,id,{...c,time:at+90*86400000}),null);
 }
});
test("read midpoint, rate, one-shot GoTo recalculated after preflight",async()=>{
 let now=at;
 const writes:string[]=[];
 const data:Record<string,unknown>={name:"Alpaca Telescope Simulator",connected:true,canslewasync:true,cansettracking:true,canpark:true,canunpark:true,rightascension:5,declination:20,azimuth:180,altitude:30,tracking:true,slewing:false,atpark:false,equatorialsystem:1,sitelatitude:c.lat,sitelongitude:c.lon,trackingrate:0};
 const driver=alpacaMount(async r=>{
  if(r.method==="PUT"){writes.push(r.member);assert.equal(r.args.RightAscension,solarMountTarget("ksiezyc","Moon",{...c,time:now})!.raDate)}
  if(r.member==="trackingrate")now+=100;
  return JSON.stringify({Value:data[r.member],ErrorNumber:0});
 },{host:"192.168.0.60",port:32323,device:0},true,()=>now);
 const sample=await driver.read(c);assert.equal(sample.at,at+50);assert.equal(sample.rate,0);
 const fresh=()=>({...c,time:now,target:solarMountTarget("ksiezyc","Moon",{...c,time:now})});
 await driver.goto(fresh(),fresh);
 assert.deepEqual(writes,["slewtocoordinatesasync"]);
});
