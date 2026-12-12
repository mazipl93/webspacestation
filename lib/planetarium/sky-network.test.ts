import {test} from "node:test";
import assert from "node:assert/strict";
import {parseRows,orbitObjects} from "./sky-orbits";
import {validCatalogue} from "./sky-network";
const iss={name:"ISS",line1:"1 25544U 98067A   26345.90453227  .00007782  00000+0  14493-3 0  9999",line2:"2 25544  51.6308 140.5419 0007170 119.4032 240.7674 15.49842334599303"};
test("ISS moves locally and expires for simulated and actual time",()=>{
 const rows=parseRows([iss],false),t=Date.UTC(2026,11,12),loc={lat:54,lon:18};
 const first=orbitObjects(rows,t,loc,t)[0],next=orbitObjects(rows,t+60000,loc,t)[0];
 assert.equal(first.id,"iss");assert.ok(Math.abs(first.alt)<=90&&first.az>=0&&first.az<360);assert.notEqual(first.alt,next.alt);
 assert.deepEqual(orbitObjects(rows,t+4*864e5,loc,t),[]);
 assert.deepEqual(orbitObjects(rows,t,loc,t+4*864e5),[]);
});
test("reject damaged TLE and group mismatch",()=>{
 assert.deepEqual(parseRows([{...iss,line1:iss.line1.slice(0,-1)+"0"}],false),[]);
 assert.deepEqual(parseRows([iss],true),[]);
});
test("reject malformed remote catalogue and offsite links",()=>{
 assert.equal(validCatalogue({limited:false,solarLinks:{},fixed:[]}),true);
 assert.equal(validCatalogue({limited:false,solarLinks:{mars:"//evil"},fixed:[]}),false);
 assert.equal(validCatalogue({limited:false,solarLinks:{},fixed:[{}]}),false);
});
