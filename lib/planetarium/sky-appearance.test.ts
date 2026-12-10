import test from "node:test";import assert from "node:assert/strict";
import {galacticDirections,clampBrightness,DEFAULT_BRIGHTNESS} from "./sky-appearance";
import {horizonBasis} from "./star-transform";
test("galactic band and centre share a perpendicular great circle across observer times",()=>{for(const t of ["2026-12-10T20:00:00Z","2027-07-01T22:00:00Z"]){const {pole,center}=galacticDirections(horizonBasis(new Date(t),{lat:54.35,lon:18.65}));assert(Math.abs(Math.hypot(...pole)-1)<1e-10);assert(Math.abs(Math.hypot(...center)-1)<1e-10);assert(Math.abs(pole.reduce((v,n,i)=>v+n*center[i],0))<.00001)}});
test("visual exposure is bounded and invalid values fall back",()=>{assert.equal(clampBrightness(99),2);assert.equal(clampBrightness(-2),.7);assert.equal(clampBrightness(NaN),DEFAULT_BRIGHTNESS)});
