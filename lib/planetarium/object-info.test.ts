import test from "node:test";import assert from "node:assert/strict";import {horizonEvents,parseCatalogueQuery} from "./object-info";
test("rise and set are interpolated between samples",()=>{const r=horizonEvents([{time:0,alt:-1,az:0,sunAlt:0},{time:1000,alt:1,az:0,sunAlt:0},{time:2000,alt:-1,az:0,sunAlt:0}]);assert.equal(r.rise,500);assert.equal(r.set,1500);assert.equal(r.state,"crossing")});
test("catalogue ID search is bounded and deterministic",()=>{assert.deepEqual(parseCatalogueQuery("hip 32349"),{key:"HIP32349",shard:13});assert.equal(parseCatalogueQuery("Sirius"),null)});
