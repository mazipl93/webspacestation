import test from "node:test";
import assert from "node:assert/strict";
import {parseObservation,parseHeroCrop} from "./observation-config";
import {effectiveObservation,effectiveCrop} from "./observation-defaults";
test("legacy compatibility and explicit disable",()=>{assert.equal(effectiveObservation({slug:"m31"}).kind,"fixed");assert.deepEqual(effectiveObservation({slug:"m31",observation:{kind:"off"}}),{kind:"off"});assert.equal(effectiveObservation({slug:"mars"}).kind,"moving");assert.equal(effectiveObservation({slug:"new"}).kind,"off")});
test("reject invalid inputs",()=>{assert.throws(()=>parseObservation({kind:"moving",command:"499' OR 1=1",fov:2}));assert.throws(()=>parseObservation({kind:"fixed",id:"x",ra:360,dec:0,fov:1,source:"https://example.com"}));assert.throws(()=>parseHeroCrop({desktopX:50,desktopY:50,mobileX:50,mobileY:50,zoom:10}));assert.equal(parseObservation(undefined),undefined)});
test("canonical config roundtrip and legacy crop",()=>{const v=effectiveObservation({slug:"m31"});assert.deepEqual(parseObservation(v),v);assert.equal(parseHeroCrop(effectiveCrop({slug:"m45"}))?.zoom,1.75)});
