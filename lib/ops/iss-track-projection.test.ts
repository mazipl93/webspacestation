import test from "node:test";
import assert from "node:assert/strict";
import {projectIssTrack2D,type IssLiveTrack} from "./iss-orbit-geo";
test("Leaflet projection does not serialize 3D orbit arrays",()=>{const full:IssLiveTrack={iss:{latitude:0,longitude:10,timestamp:123},orbitPast:[[{lat:0,lon:9}]],orbitFuture:[[{lat:0,lon:11}]],globePast:[],globeFuture:[]};assert.deepEqual(Object.keys(projectIssTrack2D(full)).sort(),["iss","orbitFuture","orbitPast"]);assert.equal(projectIssTrack2D(full).iss,full.iss)});
