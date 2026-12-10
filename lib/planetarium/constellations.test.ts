import test from "node:test";
import assert from "node:assert/strict";
import {CONSTELLATIONS} from "./constellations";
import {eqVector} from "./geometry";

test("all 88 IAU constellation identifiers have nonempty line figures and label anchors",()=>{
 const expected="And Ant Aps Aql Aqr Ara Ari Aur Boo CMa CMi CVn Cae Cam Cap Car Cas Cen Cep Cet Cha Cir Cnc Col Com CrA CrB Crt Cru Crv Cyg Del Dor Dra Equ Eri For Gem Gru Her Hor Hya Hyi Ind LMi Lac Leo Lep Lib Lup Lyn Lyr Men Mic Mon Mus Nor Oct Oph Ori Pav Peg Per Phe Pic PsA Psc Pup Pyx Ret Scl Sco Sct Ser Sex Sge Sgr Tau Tel TrA Tri Tuc UMa UMi Vel Vir Vol Vul".split(" ");
 assert.deepEqual(CONSTELLATIONS.map(f=>f.id).sort(),expected);
 assert.equal(new Set(CONSTELLATIONS.map(f=>f.name)).size,88);
 for(const f of CONSTELLATIONS){assert.ok(f.paths.length>0&&f.labels.length>0);for(const path of f.paths)assert.ok(path.length>=2);}
 assert.equal(CONSTELLATIONS.find(f=>f.id==="Ser")?.labels.length,2);
});
test("constellation data uses valid EQJ coordinates, including the RA seam",()=>{
 for(const f of CONSTELLATIONS)for(const [ra,dec] of [...f.paths.flat(),...f.labels]){
  assert.ok(Number.isFinite(ra)&&ra>=0&&ra<360&&Number.isFinite(dec)&&Math.abs(dec)<=90);
  assert.ok(Math.abs(Math.hypot(...eqVector(ra,dec))-1)<1e-12);
 }
 const orion=CONSTELLATIONS.find(f=>f.id==="Ori")!;
 assert.ok(orion.paths.flat().some(([ra,dec])=>Math.abs(ra-88.793)<.03&&Math.abs(dec-7.407)<.03),"Betelgeuse anchor");
});
