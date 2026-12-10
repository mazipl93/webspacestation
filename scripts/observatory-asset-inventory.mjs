// Generate or verify an immutable, portable inventory of prepared assets.
import {createHash} from "node:crypto";
import {createReadStream} from "node:fs";
import {readdir,readFile,stat,writeFile,rename} from "node:fs/promises";
import path from "node:path";
const root=path.resolve(process.env.WSS_ASSET_ROOT||"public/planetarium");
const indexPath=path.join(root,"asset-inventory.json");
const allowed=/\.(?:webp|jpg|jpeg|png|json|txt|bin|ktx2)$/i;
async function walk(dir){const out=[];for(const item of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,item.name);if(item.isDirectory())out.push(...await walk(p));else if(item.isFile()&&allowed.test(item.name)&&p!==indexPath)out.push(p)}return out}
async function hash(file){const h=createHash("sha256");for await(const chunk of createReadStream(file))h.update(chunk);return h.digest("hex")}
const files=(await walk(root)).sort();const entries=[];
for(const f of files){entries.push({key:path.relative(root,f).split(path.sep).join("/"),bytes:(await stat(f)).size,sha256:await hash(f)})}
const result={schema:1,files:entries,totalBytes:entries.reduce((sum,e)=>sum+e.bytes,0)};
if(process.argv.includes("--verify")){const expected=JSON.parse(await readFile(indexPath,"utf8"));if(JSON.stringify(expected)!==JSON.stringify(result)){console.error("Inventory mismatch: regenerate only after intentional data changes");process.exitCode=1}else console.log("Verified",entries.length,"assets",result.totalBytes,"bytes")}
else{await writeFile(indexPath+".tmp",JSON.stringify(result,null,2)+"\n");await rename(indexPath+".tmp",indexPath);console.log("Inventoried",entries.length,"assets",result.totalBytes,"bytes")}
