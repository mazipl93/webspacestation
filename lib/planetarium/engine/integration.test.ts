import test from "node:test";import assert from "node:assert/strict";
import {createCatalogueLoader} from "./catalogue-loader";import {createBrowserPlatform} from "./platform";
import {FrameMeter,engineBudget} from "./resources";import {parseStarManifest,decodeStarPage} from "./star-pages";
test("catalogue failure degrades to verified deep rows without a manifest",async()=>{
 const paths:string[]=[];const transport=createBrowserPlatform({assetBase:"https://example.test/v1",fetch:async input=>{const p=String(input);paths.push(p);return p.endsWith("deep.json")?new Response(JSON.stringify([[1,2,9,null]])):new Response("",{status:404})}});
 const result=await createCatalogueLoader(transport).supplemental([[3,4,5,null]],new AbortController().signal);
 assert.deepEqual(result.rows,[[3,4,5,null],[1,2,9,null]]);assert.equal(result.manifest,null);assert(result.faintError);assert(!result.deepError);assert(paths.every(p=>p.startsWith("https://example.test/v1/")));
});
test("binary corrupt page is rejected before upload",()=>{const p={band:9,sector:0,part:0,count:1,minMag:9,maxMag:9,sha256:"a".repeat(64),encoding:"i32le-v1" as const};const b=new ArrayBuffer(16);const v=new DataView(b);v.setInt32(0,3500000,true);v.setInt32(8,900000,true);assert.throws(()=>decodeStarPage(b,p));assert.equal(parseStarManifest({schema:2,catalogue:"HYG-v41",revision:"a".repeat(64),count:1,pages:[{...p,encoding:"unknown"}]}),null)});
test("sustained performance pressure and suspend preserve resource envelopes",()=>{const m=new FrameMeter();for(let i=0;i<1000;i++)m.record(2000+i*40,2025+i*40);assert(m.scale>=.65&&m.scale<=1);m.resetActivity();assert.equal(m.stats(50000).activeFps,null);for(const mobile of [true,false]){const p=engineBudget({mobile,memory:2,maxTextureSize:2048});assert(p.photo.textureBudget+p.sky+p.land+p.bodies+p.geometry+p.frame<=p.total)}});
