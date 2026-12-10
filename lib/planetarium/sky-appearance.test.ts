import test from "node:test";import assert from "node:assert/strict";
import {galacticDirections,clampBrightness,DEFAULT_BRIGHTNESS} from "./sky-appearance";
import {horizonBasis} from "./star-transform";
test("galactic band and centre share a perpendicular great circle across observer times",()=>{for(const t of ["2026-12-10T20:00:00Z","2027-07-01T22:00:00Z"]){const {pole,center}=galacticDirections(horizonBasis(new Date(t),{lat:54.35,lon:18.65}));assert(Math.abs(Math.hypot(...pole)-1)<1e-10);assert(Math.abs(Math.hypot(...center)-1)<1e-10);assert(Math.abs(pole.reduce((v,n,i)=>v+n*center[i],0))<.00001)}});
test("visual exposure is bounded and invalid values fall back",()=>{assert.equal(clampBrightness(99),2);assert.equal(clampBrightness(-2),.7);assert.equal(clampBrightness(NaN),DEFAULT_BRIGHTNESS)});

import {pollutionStrength,lunarGlow,environmentalMagnitude,clampBortle} from "./sky-appearance";
test("light pollution is bounded and monotonically dims faint stars",()=>{assert.equal(clampBortle(99),9);assert.equal(pollutionStrength(1),0);assert.equal(pollutionStrength(9),1);for(let n=2;n<=9;n++)assert.ok(pollutionStrength(n)>pollutionStrength(n-1));assert.ok(environmentalMagnitude(6,1,1,true)<environmentalMagnitude(6,0,0,true));assert.equal(environmentalMagnitude(6,1,1,false),6)});
test("moon glow responds to phase and positive altitude only",()=>{assert.equal(lunarGlow(-30,1),0);assert.equal(lunarGlow(40,0),0);assert.equal(lunarGlow(90,1),1);assert.ok(lunarGlow(45,1)>lunarGlow(45,.5));assert.ok(lunarGlow(45,1)>lunarGlow(5,1))});
