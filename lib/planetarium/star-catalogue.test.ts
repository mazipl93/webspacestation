import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {BASE_STAR_COUNT,FAINT_STAR_COUNT,limitingMagnitude,parseStarRows,visibleStarCount} from "./star-catalogue";
test("catalogues contain valid sorted complementary HYG rows",()=>{
 const base=parseStarRows(JSON.parse(readFileSync("public/planetarium/stars-hyg-v41.json","utf8")));
 const faint=parseStarRows(JSON.parse(readFileSync("public/planetarium/stars-hyg-v41-faint.json","utf8")),true);
 assert.equal(base.length,BASE_STAR_COUNT);assert.equal(faint.length,FAINT_STAR_COUNT);
 const mag=Float32Array.from(base.concat(faint).map(row=>row[2]));
 assert.ok(visibleStarCount(mag,limitingMagnitude(65))>BASE_STAR_COUNT);
 assert.ok(visibleStarCount(mag,limitingMagnitude(40))>=visibleStarCount(mag,limitingMagnitude(65)));
 assert.ok(visibleStarCount(mag,limitingMagnitude(10))>BASE_STAR_COUNT);
 assert.equal(visibleStarCount(mag,limitingMagnitude(.025)),41487);
});
test("reject malformed catalogue rather than replacing base",()=>{
 assert.throws(()=>parseStarRows([],true));
 assert.throws(()=>parseStarRows(Array.from({length:BASE_STAR_COUNT},()=>[360,0,1,null])));
});
