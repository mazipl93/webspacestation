import test from "node:test";import assert from "node:assert/strict";import {direction,cameraPose,dragCamera,zoomCamera,eqVector,canShowAltitude} from "./geometry";
const close=(a:number,b:number)=>Math.abs(a-b)<1e-10;
test("north east zenith axes",()=>{assert.deepEqual(direction(0,0),[0,0,-1]);const e=direction(0,90);assert(close(e[0],1)&&close(e[2],0));assert(close(direction(90,0)[1],1));assert(close(eqVector(90,0)[1],1))});
test("camera wraps and clamps",()=>{assert.deepEqual(cameraPose(-10,100,0.0000001),{az:350,alt:89.5,fov:.000002});assert.equal(zoomCamera({az:0,alt:0,fov:70},2).fov,100);assert.equal(dragCamera({az:180,alt:20,fov:60},100,0,600).az,170)});

test("both celestial hemispheres are reachable without changing position",()=>{assert.equal(cameraPose(40,-70,30).alt,-70);assert.equal(cameraPose(40,-100,30).alt,-89.5);assert(!canShowAltitude(-38,true));assert(canShowAltitude(-38,false));assert(canShowAltitude(0,true))});
