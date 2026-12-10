// Verify a staged directory or a public HTTPS release prefix against release.json.
import {createHash} from "node:crypto";
import {createReadStream} from "node:fs";
import {readFile,stat} from "node:fs/promises";
import path from "node:path";
const base=process.argv[2];if(!base)throw Error("Usage: node scripts/verify-observatory-release.mjs <directory or HTTPS release URL>");
const remote=base.startsWith("https://"),root=base.replace(/\/+$/,"");
const safe=k=>typeof k==="string"&&k.split("/").every(p=>/^[A-Za-z0-9._-]+$/.test(p)&&p!=="."&&p!=="..");
async function response(key){const r=await fetch(root+"/"+key,{signal:AbortSignal.timeout(90000),redirect:"error",credentials:"omit"});if(!r.ok||!r.body)throw Error(key+": HTTP "+r.status);return r}
const m=JSON.parse(remote?await (await response("release.json")).text():await readFile(path.join(root,"release.json"),"utf8"));
const {release,...payload}=m;
const digest=createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0,24);
if(m.schema!==1||release!=="v1-"+digest||!Array.isArray(m.files)||m.files.length>1000000||new Set(m.files.map(f=>f.key)).size!==m.files.length||m.files.some(f=>!safe(f.key)||!Number.isSafeInteger(f.bytes)||f.bytes<=0||! /^[a-f0-9]{64}$/.test(f.sha256)))throw Error("Invalid release inventory");
let bytes=0,checked=0;for(const f of m.files){
 const h=createHash("sha256");let n=0;
 const stream=remote?(await response(f.key)).body:createReadStream(path.join(root,f.key));
 for await(const chunk of stream){n+=chunk.length;if(n>f.bytes)throw Error("Unexpected size "+f.key);h.update(chunk)}
 if(n!==f.bytes||h.digest("hex")!==f.sha256)throw Error("Integrity mismatch "+f.key);
 bytes+=n;checked++;if(checked%200===0)console.log("Verified",checked,"/",m.files.length);
}
if(bytes!==m.totalBytes)throw Error("Total size mismatch");console.log("Verified",release,checked,"files,",bytes,"bytes");
