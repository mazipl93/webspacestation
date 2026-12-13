import test from "node:test";
import assert from "node:assert/strict";
import { inspectUploadWebp } from "./webp-upload";

function header(width:number,height:number) {
  // Synthetic container for parser tests, not a decodable photograph.
  const b=Buffer.alloc(26);
  b.write("RIFF",0);b.writeUInt32LE(18,4);b.write("WEBP",8);b.write("VP8L",12);b.writeUInt32LE(5,16);
  b[20]=0x2f;b.writeUInt32LE((width-1)|((height-1)<<14),21);
  return b;
}
test("reads bounded WebP dimensions",()=>assert.deepEqual(inspectUploadWebp(header(1920,1080)),{width:1920,height:1080}));
test("rejects oversized dimensions, truncated containers and non-WebP data",()=>{
  assert.throws(()=>inspectUploadWebp(header(1921,1080)));
  assert.throws(()=>inspectUploadWebp(header(100,100).subarray(0,25)));
  assert.throws(()=>inspectUploadWebp(Buffer.alloc(50)));
});
