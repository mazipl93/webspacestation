import test from "node:test";
import assert from "node:assert/strict";
import {browserAlpaca} from "./browser";
import {endpoint,type Request} from "./core.mjs";

test("local simulator transport rechecks identity before a write, fails closed on disconnect",async()=>{
 const ep=endpoint("127.0.0.1",32323),req:Request={...ep,method:"PUT",protocol:"alpaca",simulator:true,member:"tracking",args:{Tracking:true}};
 let active=true,name="Physical Telescope",writes=0;
 const mock:typeof fetch=async(url,opt)=>{
  assert.ok(String(url).startsWith("http://127.0.0.1:32323/api/v1/telescope/0/"));
  assert.equal(opt?.redirect,"error");assert.equal(opt?.credentials,"omit");
  if(opt?.method==="PUT"){writes++;assert.ok(String(opt.body).includes("Tracking=true"))}
  return Response.json({Value:name,ErrorNumber:0});
 };
 const transport=browserAlpaca(ep,true,()=>active,"Connection failed",mock);
 await assert.rejects(transport(req),/OmniSim/);
 name="Alpaca Telescope Simulator";
 await assert.rejects(browserAlpaca(ep,false,()=>true,"",mock)(req),/readonly/);
 await assert.rejects(transport({...req,member:"moveaxis"}),/readonly/);
 await assert.rejects(transport({...req,host:"example.org"}),/Invalid endpoint/);
 assert.equal(writes,0);
 await transport(req);
 active=false;await assert.rejects(transport(req),/Cancelled/);assert.equal(writes,1);
});
