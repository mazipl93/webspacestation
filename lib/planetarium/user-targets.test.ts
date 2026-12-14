import test from "node:test";
import assert from "node:assert/strict";
import {createUserTarget,validateUserTarget,serializeUserTargets,parseUserTargetFile,mergeUserTargets,withUserTargets,loadUserTargets,saveUserTargets,USER_TARGET_KEY} from "./user-targets";
import {planetariumAt,planetariumPath} from "./model";
import {EMPTY_CATALOGUE} from "../astronomy/sky-engine";
import {equatorialInfo} from "./object-info";
import {fieldNote} from "./field-notes";
const target={id:"user-"+"a".repeat(32),name:"Test",ra:130.5,dec:-30.25,kind:"deep" as const,note:"Private observation"};
test("validate fixed ICRS target coordinates without silently coercing",()=>{
 assert.deepEqual(validateUserTarget(target),target);
 for(const invalid of [{ra:360},{ra:-1},{ra:NaN},{dec:91},{ra:"12"},{id:"m31"},{name:""},{magnitude:Infinity}])assert.throws(()=>validateUserTarget({...target,...invalid}));
 assert.notEqual(createUserTarget(target).id,createUserTarget(target).id);
});
test("local file validation, round trip and non-destructive import",()=>{
 const raw=serializeUserTargets([target]);
 assert.deepEqual(parseUserTargetFile(raw),[target]);
 assert.deepEqual(mergeUserTargets([target],[target]),[target]);
 assert.throws(()=>mergeUserTargets([target],[{...target,name:"overwrite"}]));
 assert.throws(()=>parseUserTargetFile(JSON.stringify({schema:1,targets:[target,target]})));
 assert.throws(()=>parseUserTargetFile(" ".repeat(600000)));
 const map=new Map<string,string>();
 const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)}};
 assert.deepEqual(loadUserTargets(storage),[]);
 saveUserTargets(storage,[target]);assert.deepEqual(loadUserTargets(storage),[target]);
 map.set(USER_TARGET_KEY,"broken");assert.throws(()=>loadUserTargets(storage));
});
test("private targets are part of the computed sky and never replace the remote catalogue",()=>{
 const c=withUserTargets(EMPTY_CATALOGUE,[target]);
 assert.equal(EMPTY_CATALOGUE.fixed.length,0);assert.equal(c.fixed.length,1);
 for(const loc of [{lat:54.35,lon:18.65},{lat:-33.86,lon:151.21}]){
  const time=new Date("2026-12-14T20:00:00Z");
  const found=planetariumAt(time,loc,c).objects.find(o=>o.id===target.id)!;
  assert.ok(found&&Number.isFinite(found.alt)&&Number.isFinite(found.az));
  assert.equal(found.note,target.note);assert.equal(fieldNote(found),target.note);
  assert.equal(equatorialInfo(found,time,loc,c)?.ra,target.ra/15);
  assert.equal(equatorialInfo(found,time,loc,c)?.dec,target.dec);
  assert.ok(planetariumPath(target.id,"2026-12-14",loc,c,"UTC").length>90);
 }
});

test("user can create their own target at M31 without replacing the public object",()=>{
 const custom={...target,name:"M31",ra:10.6847,dec:41.2688};
 const result=planetariumAt(new Date("2026-12-14T20:00:00Z"),{lat:54,lon:18},withUserTargets(EMPTY_CATALOGUE,[custom]));
 assert.equal(result.objects.filter(o=>o.id===custom.id).length,1);
 assert.equal(result.objects.find(o=>o.id===custom.id)?.messier,undefined);
 assert.ok(result.objects.some(o=>o.messier===31&&o.id!==custom.id));
});
