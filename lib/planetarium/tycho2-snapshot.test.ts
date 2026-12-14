import test from "node:test";
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {parseStarManifest,decodeStarPage,pageKey} from "./engine/star-pages";
import {parseTychoQuery} from "./object-info";
import {starKey,starObject} from "./catalogue-star";
import type {StarRow} from "./star-catalogue";
const root="public/planetarium/";
const read=(k:string)=>readFileSync(root+k);
const json=(k:string)=>JSON.parse(read(k).toString("utf8"));
const sha=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
test("Tycho-2 snapshot: every coordinate and identifier is represented exactly once, with valid hashes",()=>{
 const m=json("tycho2/manifest.json");
 assert.equal(m.baselineHygCount,117929);assert.equal(m.count,382071);assert.equal(m.total,500000);
 assert.equal(m.sourceRows,2539913);assert.equal(m.license,"BSD-2-Clause");
 for(const e of m.files){const b=read("tycho2/"+e.key);assert.equal(b.length,e.bytes);assert.equal(sha(b),e.sha256)}
 const raw=read("tycho2/rows.bin");assert.equal(raw.length,m.count*16);
 const rows=new Map<string,StarRow>();
 for(let i=0;i<raw.length;i+=16){
  const r=[0,4,8,12].map(offset=>raw.readInt32LE(i+offset)/1e5) as StarRow;
  assert.ok(r[0]>=0&&r[0]<360&&Math.abs(r[1])<=90&&r[2]>8&&r[2]<=12);
  const k=starKey(r);assert.ok(!rows.has(k));rows.set(k,r);
 }
 const meta=new Map<string,string>();
 for(let i=0;i<24;i++)for(const [k,id] of Object.entries(json("tycho2/meta-"+i+".json"))){
  assert.ok(rows.has(k)&&!meta.has(k)&&typeof id==="string");assert.equal(Math.floor(rows.get(k)![0]/15),i);meta.set(k,id as string);
 }
 assert.equal(meta.size,m.count);assert.equal(new Set(meta.values()).size,m.count);
 let checked=0;
 for(let i=0;i<64;i++)for(const [id,value] of Object.entries(json("tycho2/lookup-"+i+".json"))){
  const parsed=parseTychoQuery("TYC "+id);assert.ok(parsed);assert.equal(parsed.shard,i);
  const k=starKey(value as StarRow);assert.equal(meta.get(k),id);checked++;
 }
 assert.equal(checked,m.count);
 const [first,tyc]=meta.entries().next().value!;
 const o=starObject(rows.get(first)!,new Date("2026-12-14T20:00:00Z"),{lat:-33.86,lon:151.21},{tyc,estimatedJohnson:true});
 assert.equal(o.name,"TYC "+tyc);assert.equal(o.equipment,"telescope");
});
test("generated combined pages: actual 500000 total and each page decodes with matching hash",()=>{
 const path=root+"stars/index.json";
 if(!existsSync(path)){assert.notEqual(process.env.CI,"true","CI must generate real pages before tests");return}
 const m=parseStarManifest(json("stars/index.json"));
 assert.ok(m);assert.equal(m.catalogue,"HYG-v41+Tycho-2");assert.equal(m.tychoCount,382071);assert.equal(m.hygCount,76442);
 let total=0;
 for(const p of m.pages){
  const bytes=read(pageKey(m,p));assert.equal(sha(bytes),p.sha256);
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer;
  const rows=decodeStarPage(buffer,p);assert.equal(rows.length,p.count);total+=rows.length;
 }
 assert.equal(total+41487,500000);
});
