import test from "node:test";
import assert from "node:assert/strict";
import {isObservationCity,parseObservationWeather} from "./observation-weather";
const now=new Date("2026-12-10T12:00:00Z");
const base={daily:{sunrise:["2026-12-10T07:40"],sunset:["2026-12-10T15:22"]},current:{time:"2026-12-10T13:00",cloud_cover:0},hourly:{time:["2026-12-10T21:00"],cloud_cover:[75]}};
test("city allowlist rejects arbitrary coordinates and inherited properties",()=>{assert.equal(isObservationCity("Gdańsk"),true);assert.equal(isObservationCity("toString"),false);assert.equal(isObservationCity("52,21"),false)});
test("weather preserves zero and uses correct evening slot",()=>{const r=parseObservationWeather(base,now);assert.equal(r.cloud,0);assert.equal(r.eveningCloud,75);assert.equal(r.sunset,"15:22");assert.equal(r.day,"2026-12-10")});
test("missing and invalid cloud measurements stay null",()=>{const r=parseObservationWeather({...base,current:{time:"2026-12-10T13:00",cloud_cover:-1},hourly:{time:[],cloud_cover:[]}},now);assert.equal(r.cloud,null);assert.equal(r.eveningCloud,null);assert.throws(()=>parseObservationWeather({},now))});
