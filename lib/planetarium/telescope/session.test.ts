import {test} from "node:test";
import assert from "node:assert/strict";
import {alpacaMount,endpoint,targetBlock,synscanMount,type MountContext,type Request} from "./core.mjs";
const ctx:MountContext={time:1000,lat:54,lon:18,sunAlt:-20,sunAz:0,speed:1,target:{name:"Test",ra:5,dec:20,raDate:5,decDate:20,az:180,alt:30}};
function fixture(sim=true){
 const fields:Record<string,unknown>={name:"Alpaca Telescope Simulator",connected:true,canslewasync:true,cansettracking:true,canpark:true,canunpark:true,rightascension:5,declination:20,azimuth:180,altitude:30,tracking:true,slewing:false,atpark:false,equatorialsystem:2,sitelatitude:54,sitelongitude:18};
 const writes:string[]=[];
 const driver=alpacaMount(async(r:Request)=>{
  if(r.method==="PUT")writes.push(r.member);
  return JSON.stringify({Value:fields[r.member],ErrorNumber:0});
 },endpoint("127.0.0.1",32323),sim,()=>1000);
 return {driver,fields,writes};
}
test("failed capability read is retried and differs from an unsupported GoTo",async()=>{
 const {driver,fields}=fixture();
 fields.canslewasync=null;
 await assert.rejects(driver.read(ctx),/canslewasync/);
 fields.canslewasync=false;
 assert.equal(targetBlock(ctx,await driver.read(ctx),1000),"noSlew");
});
test("no command after simulator replacement or invalid site",async()=>{
 const {driver,fields,writes}=fixture();
 await driver.read(ctx);
 await assert.rejects(driver.goto({...ctx,lat:NaN}),/site/);
 fields.name="HEQ5 Simulator Bridge";
 await assert.rejects(driver.goto(ctx),/readonly/);
 assert.deepEqual(writes,[]);
});
test("ASCOM monitoring stays read-only across driver names",async()=>{
 for(const name of ["HEQ5","EQ6-R","Celestron","iOptron","AM5","Alpaca Telescope Simulator"]){
  const {driver,fields,writes}=fixture(false);fields.name=name;
  assert.equal((await driver.read(ctx)).control,false);
  await assert.rejects(driver.goto(ctx));await assert.rejects(driver.abort());
  assert.deepEqual(writes,[]);
 }
});
test("SynScan optional park query cannot imply confirmed unpark",async()=>{
 const driver=synscanMount(async r=>{
  assert.equal(r.method,"GET");
  const values:Record<string,string>={RightAscensionDeclinationGet:"5,20",AzimuthAltitudeGet:"180,30",TrackingGet:"1",SlewingGet:"0"};
  if(!(r.member in values))throw Error("Unavailable");
  return "Ok,"+r.member+","+values[r.member];
 },endpoint("127.0.0.1",11881));
 assert.equal((await driver.read(ctx)).parkUnknown,true);
 await assert.rejects(driver.goto(ctx),/readonly/);
});
