// Run only against a standalone OmniSim 0.5 instance on loopback.
import {browserAlpaca} from "../lib/planetarium/telescope/browser";
import {alpacaMount,endpoint,targetBlock,angularDistance,type MountContext} from "../lib/planetarium/telescope/core.mjs";
import {mountHorizontal,mountEquatorial,simulatorDateFrame} from "../lib/planetarium/telescope/sky";
import {Body,Equator,Observer} from "astronomy-engine";
import assert from "node:assert/strict";
import {setTimeout as delay} from "node:timers/promises";
async function run(){
 const ep=endpoint('127.0.0.1',32323),io=browserAlpaca(ep,true,()=>true,'Network error');
 const driver=alpacaMount(io,ep,true);
 const ctx:MountContext={time:Date.now(),lat:0,lon:0,sunAlt:0,sunAz:0,speed:1,target:null};
 const start=await driver.read(ctx);
 assert.equal(start.name,"Alpaca Telescope Simulator");
 assert.ok(!start.slewing);
 ctx.lat=start.lat!;ctx.lon=start.lon!;
 function live(){
  const time=Date.now(),base={...ctx,time};
  const sun=Equator(Body.Sun,new Date(time),new Observer(ctx.lat,ctx.lon,0),false,true);
  const pos=mountHorizontal(sun.ra,sun.dec,base);
  const alt=40,az=[165,195,120,240].find(a=>angularDistance(a,alt,pos.az,pos.alt)>45)!;
  const eq=mountEquatorial(az,alt,base);
  return {...base,sunAlt:pos.alt,sunAz:pos.az,target:{name:"OmniSim test",az,alt,...eq,...simulatorDateFrame(eq.ra,eq.dec,time)}};
 }
 async function waitFor(test:(state:typeof start)=>boolean){
  for(let i=0;i<100;i++){const state=await driver.read(ctx);if(test(state))return state;await delay(400)}
  throw Error("Simulator timeout");
 }
 try{
  if(start.parked)await driver.unpark();
  await waitFor(s=>!s.parked);
  await driver.track(true,ctx);
  const ready=await waitFor(s=>s.tracking);
  console.log("ready",ready.frame,ready.lat,ready.lon);
  assert.equal(targetBlock(live(),ready),null);
  const ref=live();await driver.goto(ref,live);
  await delay(500);
  const end=await waitFor(s=>!s.slewing);
  const error=angularDistance(end.az,end.alt,ref.target.az,ref.target.alt);
  console.log("GoTo error (deg)",error);assert.ok(error<0.5);
  await driver.park();await waitFor(s=>s.parked);
  await assert.rejects(driver.goto(live()),/parked/);
  await driver.unpark();await waitFor(s=>!s.parked);
  console.log("Park + interlock + unpark OK");
 }finally{
  await driver.abort();await waitFor(s=>!s.tracking&&!s.slewing);
  console.log("Abort + tracking off OK");
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
