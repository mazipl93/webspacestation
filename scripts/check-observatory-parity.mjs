// Reference from the signed ALPHA.30 build 23. Include coordinates, magnitudes,
// tile boundaries and photo calibration. Updating the baseline requires checking
// a matching mobile build. Server-side additions remain versioned independently.
import {readFileSync as read,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const root=process.argv[2]||"public/planetarium";
const bytes=k=>read(root+"/"+k);
const json=k=>JSON.parse(bytes(k));
const hash=b=>createHash("sha256").update(b).digest("hex");
const pins=JSON.parse(read("data/planetarium/alpha30-reference.json"));
for(const [k,v] of Object.entries(pins.files))assert.equal(hash(bytes(k)),v,k);
const m=json("stars/index.json");
let stars=json("stars-hyg-v41.json").length+json("stars-hyg-v41-faint.json").length;
for(const p of m.pages){
 const file="stars/"+m.revision+"/"+p.band+"-"+p.sector+"-"+p.part+".bin";
 assert.equal(hash(bytes(file)),p.sha256,file);stars+=p.count;
}
assert.equal(stars,500000);
const cards=json("survey/manifest.json").images;
for(const c of cards)assert.equal(hash(bytes("survey/"+c.id+".jpg")),c.sha256,c.id);
const fields=json("optical/library.json").fields;
const sorted=fields.map(f=>[f.id,f.asset,f.sha256,f.ra,f.dec,f.northRight,f.width,f.height]).sort();
assert.equal(hash(JSON.stringify(sorted)),pins.plates,"Optical registration differs from Android");
for(const f of fields){
 const dir="optical/"+f.id+"/";
 assert.equal(json(dir+"wcs.json").sha256,f.sha256);
 assert.ok(existsSync(root+"/"+dir+"512.webp"),f.id);
}
const extra=JSON.parse(read("data/planetarium/sky-additions.json"));
const ids=new Set([...fields,...extra].map(o=>o.id));
assert.equal(ids.size,fields.length+extra.length);
for(const c of cards)ids.add(c.id);
console.log("WSS parity OK",{stars,pages:m.pages.length,plates:fields.length,extra:extra.length,survey:cards.length,targets:ids.size});
