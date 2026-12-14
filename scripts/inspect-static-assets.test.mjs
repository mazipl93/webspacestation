import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,writeFile,rm,truncate} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {inspectAssets} from "./inspect-static-assets.mjs";
test("offline asset inventory counts nested files and remaining slots",async()=>{
 const root=await mkdtemp(join(tmpdir(),"wss-inventory-"));
 try{
  await mkdir(join(root,"_next"));await writeFile(join(root,"_next","a.js"),"abc");await writeFile(join(root,"page.html"),"12345");
  const x=await inspectAssets(root);assert.equal(x.files,2);assert.equal(x.bytes,8);assert.equal(x.remainingFreeSlots,19998);assert.equal(x.withinFreeLimits,true);
  await truncate(join(root,"page.html"),25*1024*1024+1);const y=await inspectAssets(root);assert.equal(y.withinFreeLimits,false);assert.deepEqual(y.oversized,["page.html"]);
 }finally{await rm(root,{recursive:true,force:true})}
});
