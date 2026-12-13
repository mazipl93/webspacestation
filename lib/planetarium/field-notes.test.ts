import test from "node:test";
import assert from "node:assert/strict";
import {NAMED_STARS} from "./named-stars";
import {fieldNote} from "./field-notes";
import {planetariumAt,planetariumPath} from "./model";
import {validCatalogue} from "./sky-network";
import baseline from "./sky-baseline.json";
test("Offline Atlas fallback and named HYG targets have usable coordinates and descriptions",()=>{
 const c=baseline.data;
 assert.ok(validCatalogue(c));
 const loc={lat:54.35,lon:18.65},sky=planetariumAt(new Date("2026-12-13T21:00:00Z"),loc,c);
 const stars=NAMED_STARS.filter(s=>s.id.startsWith("hip-"));
 assert.equal(new Set(stars.map(s=>s.id)).size,80);
 for(const star of stars){
  const found=sky.objects.filter(o=>o.id===star.id);
  assert.equal(found.length,1);
  assert.ok(Number.isFinite(found[0].alt)&&Number.isFinite(found[0].az));
  assert.ok(fieldNote(found[0]).includes(star.con));
 }
 assert.ok(planetariumPath(stars[0].id,"2026-12-13",loc,c).length>2);
 assert.equal(sky.objects.find(o=>o.id==="merkury")?.href,"/atlas/planety/merkury");
});
