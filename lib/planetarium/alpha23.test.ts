import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {headingGuard} from "./aim";
import {between} from "./motion";
import {NAMED_STARS} from "./named-stars";
import {withRemoteTargets,mergeLibrary,preview} from "./sky-network";
import {loadTables,outerMoons,vectorAt} from "./outer-moons";
import {avmTarget,checkAvm} from "./avm";
import additions from "../../data/planetarium/sky-additions.json";
import {moonImages} from "./moon-images";
test("catalogue HYG and Centauri companions",()=>{
 assert.equal(new Set(NAMED_STARS.map(s=>s.id)).size,NAMED_STARS.length);
 for(const star of NAMED_STARS)assert.ok(star.ra>=0&&star.ra<360&&Math.abs(star.dec)<=90);
 assert.equal(NAMED_STARS.filter(s=>/Centauri/.test(s.name)).length,3);
});
test("reject one 180 degree fault but follow a sustained turn",()=>{
 const guard=headingGuard();
 assert.ok(guard(359,45,0));assert.ok(guard(1,45,9));assert.ok(!guard(181,45,17));
 assert.ok(guard(2,45,25));assert.ok(!guard(182,45,40));assert.ok(guard(182,45,155));
});
test("interpolation crosses north",()=>{
 const star={id:"t",name:"test",az:359,alt:0,kind:"star" as const,equipment:"eye" as const};
 const z=between([star],[{...star,az:1}])(.5)[0];
 assert.ok(Math.min(z.az,360-z.az)<.00001);
});
test("all added Hubble frames pass TAN and load without duplicate targets",()=>{
 const base={schema:1 as const,fields:[],revision:"a".repeat(64)};
 const sky=withRemoteTargets({fixed:[],solarLinks:{},limited:false,plates:base,...{additions}});
 assert.equal(sky.fixed.length,additions.length);
 assert.equal(mergeLibrary(base,sky).fields.length,additions.length);
 for(const f of additions){
  const pt=avmTarget(checkAvm(f.plate),f.target.ra,f.target.dec);
  assert.ok(pt.x>.02&&pt.x<.98&&pt.y>.02&&pt.y<.98);assert.ok(preview(f.id).includes(f.plate.asset));
 }
});
test("JPL positions are bounded, usable in both hemispheres, all moons illustrated",()=>{
 const b=readFileSync("public/observatory-moons/2026-12.bin");loadTables(Uint8Array.from(b).buffer);
 assert.equal(Object.keys(moonImages).length,20);
 for(const media of Object.values(moonImages))assert.ok(readFileSync("public"+media.url).length>1000);
 assert.ok(Math.abs(vectorAt("tryton",2461375.5-2451545)![0]-29.4625072921472)<1e-10);
 for(const lat of [-65,0,54])for(const day of [1,11,30]){
  const loc={lat,lon:18.6};
  const items=outerMoons(new Date(Date.UTC(2026,11,day,19,21)),loc);
  assert.equal(items.length,16);
  for(const p of items)assert.ok(moonImages[p.id]&&Math.abs(p.alt)<=90&&p.az>=0&&p.az<360);
  assert.deepEqual(outerMoons(new Date("2028-01-01"),loc),[]);
 }
});
test("JPL extension covers 2027 without extrapolation",()=>{
 const bytes=Uint8Array.from(readFileSync("public/observatory-moons/2026-27.bin"));
 loadTables(bytes.buffer);
 const site={lat:54.35,lon:18.65};
 for(const date of ["2027-02-01","2027-07-20","2027-12-31T23:59:59Z"]){
  const found=outerMoons(new Date(date),site);
  assert.equal(found.length,16);
  assert.ok(found.every(m=>Number.isFinite(m.alt)&&Number.isFinite(m.az)));
 }
 assert.throws(()=>loadTables(bytes.buffer.slice(0,-8)));
 assert.equal(outerMoons(new Date("2028-01-03"),site).length,0);
});
