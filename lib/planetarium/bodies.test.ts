import test from "node:test";import assert from "node:assert/strict";import {angularDiameter} from "./bodies";import {planetariumAt} from "./model";import {EMPTY_CATALOGUE} from "../astronomy/sky-engine";
test("physical angular diameters and finite illumination",()=>{assert(Math.abs(angularDiameter(695700,1)-.533)<.01);const sky=planetariumAt(new Date("2026-12-10T20:00:00Z"),{lat:54.35,lon:18.65},EMPTY_CATALOGUE);assert.equal(sky.discs.length,14);const moon=sky.discs.find(x=>x.id==="ksiezyc")!;assert(moon.diameter>.45&&moon.diameter<.6);assert(Math.abs(moon.phase-sky.moonFraction)<.02);assert(sky.discs.every(p=>Number.isFinite(p.diameter)&&p.phase>=0&&p.phase<=1));});

import {readFileSync,existsSync} from "node:fs";
import {MOON_DATA} from "./bodies";
import {loadTables} from "./outer-moons";
test("twenty satellite discs use live distances, maps and Sun directions",()=>{
 const data=readFileSync("public/observatory-moons/2026-12.bin");
 loadTables(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength) as ArrayBuffer);
 const at=(date:string)=>planetariumAt(new Date(date),{lat:54.35,lon:18.65},EMPTY_CATALOGUE).discs;
 const a=at("2026-12-19T18:00Z"),b=at("2027-01-15T07:00Z");
 assert.equal(a.length,30);
 for(const [id,[,,map]] of Object.entries(MOON_DATA)){
  const disc=a.find(p=>p.id===id)!,next=b.find(p=>p.id===id)!;
  assert.ok(existsSync("public/planetarium/textures/moons/"+map+".webp"));
  assert.ok(disc.diameter>0&&disc.diameter<.002&&disc.diameter!==next.diameter);
  assert.ok(disc.phase>=0&&disc.phase<=1&&disc.phase!==next.phase);
  assert.ok(Math.abs(Math.hypot(...disc.light)-1)<1e-8);
  assert.ok(Math.abs(Math.hypot(...disc.prime)-1)<1e-8);
 }
 assert.ok(a.find(d=>d.id==="tytan")!.phase>.99);
});
