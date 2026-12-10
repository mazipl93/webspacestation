import test from "node:test";import assert from "node:assert/strict";import {direction,cameraPose,dragCamera,zoomCamera,eqVector} from "./geometry";
const close=(a:number,b:number)=>Math.abs(a-b)<1e-10;
test("north east zenith axes",()=>{assert.deepEqual(direction(0,0),[0,0,-1]);const e=direction(0,90);assert(close(e[0],1)&&close(e[2],0));assert(close(direction(90,0)[1],1));assert(close(eqVector(90,0)[1],1))});
test("camera wraps and clamps",()=>{assert.deepEqual(cameraPose(-10,100,0.001),{az:350,alt:89.5,fov:.025});assert.equal(zoomCamera({az:0,alt:0,fov:70},2).fov,100);assert.equal(dragCamera({az:180,alt:20,fov:60},100,0,600).az,170)});
