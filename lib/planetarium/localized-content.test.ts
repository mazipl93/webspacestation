import test from "node:test";
import assert from "node:assert/strict";
import {CONSTELLATIONS} from "./constellations";
import {displayConstellation,displayObjectName} from "./english-objects";
import {ngcEditorial} from "./ngc-editorial";
import {userTargetError} from "./user-target-errors";
import {MESSIER} from "./messier";
import {messierEditorial} from "./editorial-messier";
test("Every IAU constellation has a consistent English/Latin display name",()=>{
 assert.equal(CONSTELLATIONS.length,88);
 for(const c of CONSTELLATIONS){
  assert.equal(displayConstellation(c.name,"pl"),c.name);
  assert.equal(displayConstellation(c.name,"en"),displayConstellation(c.id,"en"));
  assert.ok(displayConstellation(c.name,"en").length>0);
 }
 assert.equal(displayConstellation("Wielka Niedźwiedzica","en"),"Ursa Major");
 assert.equal(displayConstellation("Trójkąt Letni","en"),"Summer Triangle");
 assert.equal(displayObjectName({id:"tytan",name:"Tytan"},"en"),"Titan");
});
test("Messier notes cover every entry, including historical asterisms",()=>{
 assert.equal(MESSIER.length,110);
 for(const row of MESSIER){assert.ok(messierEditorial(row,"pl").length>20,String(row.n));assert.ok(messierEditorial(row,"en").length>20,String(row.n))}
 for(const [id,word] of [[24,"window"],[40,"Two stars"],[73,"asterism"],[102,"NGC 5866"]] as const){
  assert.ok(messierEditorial(MESSIER.find(m=>m.n===id)!,"en").includes(word),String(id));
 }
});
test("Direct OpenNGC search describes known properties and explicitly handles unknown classification",()=>{
 const row={id:"NGC 265",name:"",ra:0,dec:0,type:"OCl",size:3.5,mag:12};
 assert.match(ngcEditorial(row,"pl"),/Gromada otwarta/);assert.match(ngcEditorial(row,"en"),/Open cluster/);
 assert.match(ngcEditorial(row,"en"),/3.5′/);
 const unknown=ngcEditorial({...row,type:"unknown",size:null,mag:null},"en");
 assert.match(unknown,/unspecified classification/);assert.doesNotMatch(unknown,/magnitude:|angular size:/);
});
test("Custom-object validation does not leak Polish messages into English UI",()=>{
 assert.equal(userTargetError(Error("Nieprawidłowa jasność."),"en"),"Invalid magnitude.");
 assert.equal(userTargetError(Error("Nieprawidłowa jasność."),"pl"),"Nieprawidłowa jasność.");
 assert.match(userTargetError(Error("internal parser error"),"en"),/Invalid object data/);
});
