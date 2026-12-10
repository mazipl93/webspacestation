import test from "node:test";
import assert from "node:assert/strict";
import {parseXray,parseFlares,parseRegions,parseAlerts,fluxClass} from "./solar-activity";
const time="2026-12-10T09:00:00Z";
test("GOES long channel only; invalid flux is never zero",()=>{assert.deepEqual(parseXray([{energy:"0.1-0.8nm",time_tag:time,flux:1e-5},{energy:"0.05-0.4nm",time_tag:time,flux:3e-4},{energy:"0.1-0.8nm",time_tag:time,flux:null}]),[{time:"2026-12-10T09:00:00.000Z",value:1e-5}]);assert.equal(parseXray([{energy:"0.1-0.8nm",time_tag:time,flux:null}]),null);assert.equal(fluxClass(1e-5),"M1.0");assert.equal(fluxClass(0),"—")});
test("distinguish unavailable from valid empty",()=>{assert.equal(parseAlerts(null),null);assert.deepEqual(parseAlerts([]),[]);assert.equal(parseFlares([{max_time:time,class_type:"?"}]),null)});
test("region report latest date and nullable measurements",()=>{assert.deepEqual(parseRegions([{region:1111,last_date:"2026-12-09",num_spots:5},{region:1112,last_date:"2026-12-10",num_spots:null,area:0}]),[{id:"1112",date:"2026-12-10",magClass:null,spots:null,area:0,location:null}])});

test("current NOAA observed_date and number_spots schema",()=>{const r=parseRegions([{observed_date:"2026-12-10",region:4587,number_spots:14,area:320,mag_class:"B",location:"S03W32"}]);assert.equal(r?.[0].spots,14);assert.equal(r?.[0].date,"2026-12-10");assert.equal(r?.[0].location,"S03W32")});
