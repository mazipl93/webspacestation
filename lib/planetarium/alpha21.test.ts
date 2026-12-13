import test from "node:test";
import assert from "node:assert/strict";
import {avmGrid,checkAvm,avmTarget} from "./avm";
import {mergeLibrary,preview} from "./sky-network";
import {OPTICAL_FIELDS} from "./optical-geometry";
import {followAim} from "./aim";
const a={asset:"sample",credit:"ESA",sha256:"f".repeat(64),ra:359.99,dec:0,x:500.5,y:500.5,w:1000,h:1000,sx:-.001,sy:.001,rot:0};
test("TAN checks frame edges including RA wrap",()=>{
 assert.ok(avmTarget(checkAvm(a),.02,0).x<.5);
 assert.throws(()=>avmTarget(a,180,0));assert.throws(()=>checkAvm({...a,asset:"../bad"}));
 assert.equal(avmGrid(a).directions.length,169);
});
test("photo replacement by digest without a duplicate field",()=>{
 const f={...OPTICAL_FIELDS[0],calibration:"avm" as const,tiled:false,sha256:"a".repeat(64)};
 const base={schema:1 as const,fields:[f],revision:"b".repeat(64)};
 const data={fixed:[],solarLinks:{},limited:false,plates:{...base,fields:[{...f,sha256:a.sha256}]}};
 const merged=mergeLibrary(base,data);
 assert.equal(merged.fields.length,1);assert.equal(merged.fields[0].sha256,a.sha256);assert.ok(preview(f.id).includes(a.sha256));
 mergeLibrary(base,{fixed:[],limited:false,solarLinks:{}});
 assert.ok(!preview(f.id).includes("?v="));
});
test("tiny movement is resolved at telescope zoom",()=>assert.ok(followAim({az:0,alt:0,fov:1},.02,0,false).az>0));
