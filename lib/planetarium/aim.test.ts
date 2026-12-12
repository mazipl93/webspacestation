import test from "node:test";
import assert from "node:assert/strict";
import {followAim} from "./aim";
const p={az:359,alt:10,fov:45};
test("North crossing follows the short arc",()=>assert.ok(followAim(p,1,10,false).az>359));
test("First reading locks without changing zoom",()=>assert.deepEqual(followAim(p,-90,20,true),{az:270,alt:20,fov:45}));
test("Reject jitter and invalid readings",()=>{
  assert.equal(followAim(p,359.05,10,false),p);
  assert.equal(followAim(p,NaN,10,true),p);
});
test("Azimuth remains stable at zenith",()=>assert.equal(followAim(p,45,90,true).az,359));
test("Compass settles at the same rate on 60 and 120 Hz displays",()=>{
  function step(hz:number){
    let current=p;
    for(let i=0;i<hz/10;i++)current=followAim(current,3,11,false,1000/hz);
    return current;
  }
  assert.ok(Math.abs(step(60).az-step(120).az)<.06);
});
