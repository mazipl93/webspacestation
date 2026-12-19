import test from "node:test";
import assert from "node:assert/strict";
import {discoveryFrames} from "./sky-photos";
import {OPTICAL_FIELDS} from "./optical-geometry";
import type {SkyObject} from "@/lib/astronomy/sky-types";

test("Discover merges actual targets into the existing frames, retaining object identity",()=>{
 const target=(id:string,alt:number):SkyObject=>({id,name:id,alt,az:0,kind:"solar",equipment:"telescope"});
 const objects=[target("ziemia",0),target("tytan",32),target("iss",-15),target("sgr",8),
  ...OPTICAL_FIELDS.slice(0,8).map(f=>target(f.id,12))];
 const frames=discoveryFrames(objects,[...OPTICAL_FIELDS,OPTICAL_FIELDS[0]]);
 assert.equal(frames[0].obj.id,OPTICAL_FIELDS[0].id);
 assert.equal(frames.length,11);
 assert.equal(new Set(frames.map(f=>f.obj.id)).size,11);
 assert.equal(frames[1].obj,objects[1]);
 assert.ok(frames.every(f=>objects.includes(f.obj)&&f.obj.id!=="ziemia"));
 assert.equal(frames.find(f=>f.obj.id==="iss")?.obj.alt,-15);
 assert.equal(frames.find(f=>f.obj.id==="sgr")?.obj,objects[3]);
});
