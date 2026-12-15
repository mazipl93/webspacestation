import test from "node:test";
import assert from "node:assert/strict";
import {nativeDevicePosition,positionIssue} from "./device-position";
const fix={coords:{latitude:54.35,longitude:18.65,accuracy:12}};
function provider(initial={location:"prompt",coarseLocation:"prompt"},grant={location:"granted",coarseLocation:"granted"},responses:(typeof fix|{code:string})[]=[fix]){
 const calls:unknown[]=[];
 return {calls,checkPermissions:async()=>initial,requestPermissions:async(p:unknown)=>{calls.push(p);return grant},getCurrentPosition:async(p:unknown)=>{calls.push(p);const result=responses.shift();if(!result||"code" in result)throw result??Error("No response");return result}};
}
test("explicit GPS requests both Android location permissions and uses precise mode",async()=>{
 const p=provider();assert.deepEqual(await nativeDevicePosition(p,true),{lat:54.35,lon:18.65,accuracy:12});
 assert.deepEqual(p.calls,[{permissions:["location"]},{enableHighAccuracy:true,timeout:10000,maximumAge:60000}]);
});
test("approximate permission works and automatic refresh never requests permissions",async()=>{
 const p=provider({location:"denied",coarseLocation:"granted"});
 await nativeDevicePosition(p,false);assert.deepEqual(p.calls,[{enableHighAccuracy:false,timeout:12000,maximumAge:60000}]);
 const no=provider();await assert.rejects(nativeDevicePosition(no,false),e=>positionIssue(e)==="permission");assert.deepEqual(no.calls,[]);
});
test("precise timeout falls back to approximate location",async()=>{
 const p=provider({location:"granted",coarseLocation:"granted"},undefined,[{code:"OS-PLUG-GLOC-0010"},fix]);
 assert.equal((await nativeDevicePosition(p,true)).lat,54.35);
 assert.deepEqual(p.calls,[{enableHighAccuracy:true,timeout:10000,maximumAge:60000},{enableHighAccuracy:false,timeout:12000,maximumAge:60000}]);
});
test("disabled location does not loop or retry",async()=>{
 const p=provider({location:"granted",coarseLocation:"granted"},undefined,[{code:"OS-PLUG-GLOC-0007"}]);
 await assert.rejects(nativeDevicePosition(p,true),e=>positionIssue(e)==="disabled");assert.equal(p.calls.length,1);
});
test("denied permission and invalid fix do not invent coordinates",async()=>{
 const p=provider(undefined,{location:"denied",coarseLocation:"denied"});
 await assert.rejects(nativeDevicePosition(p,true),e=>positionIssue(e)==="permission");
 const bad=provider({location:"denied",coarseLocation:"granted"},undefined,[{coords:{latitude:100,longitude:18,accuracy:10}}]);
 await assert.rejects(nativeDevicePosition(bad,true),e=>positionIssue(e)==="unavailable");
});
