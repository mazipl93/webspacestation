// Generate original WSS derivatives from public, pinned photographic assets.
import sharp from "sharp";
import {createHash} from "node:crypto";
import {mkdir,readFile,rename,writeFile} from "node:fs/promises";
import path from "node:path";
const out=path.resolve("public/planetarium/sky");
await mkdir(out,{recursive:true});
async function source(url,hash,local){
 const b=local?await readFile(local):Buffer.from(await (async()=>{const r=await fetch(url,{signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error("HTTP "+r.status+" "+url);return r.arrayBuffer()})());
 if(createHash("sha256").update(b).digest("hex")!==hash)throw Error("Source hash mismatch "+url);
 return b;
}
async function save(name,bytes){const target=path.join(out,name);await writeFile(target+".tmp",bytes);await rename(target+".tmp",target);console.log("[planetarium] "+name+" "+bytes.length+" bytes")}
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
async function sky(){
 const buf=await source("https://cdn.eso.org/images/original/eso0932a.tif","10f209ab83e1fd89e7fa1ed70277ffc6ed19c43549f04ec637c6806d98aff035",process.env.WSS_ESO_SOURCE);
 const w=4096,h=2048;
 const raw=await sharp(buf).resize(w,h,{fit:"fill"}).removeAlpha().toColourspace("srgb").raw().toBuffer();
 // Use a continuous, luminance-aware filter rather than erosion/dilation,
 // which introduced square footprints and destroyed the actual dust lanes.
 // A 3x3 median only estimates isolated peaks; most photographic signal is retained.
 const median=await sharp(raw,{raw:{width:w,height:h,channels:3}}).median(3).raw().toBuffer();
 const local=await sharp(median,{raw:{width:w,height:h,channels:3}}).blur(1.05).raw().toBuffer();
 const opened=Buffer.alloc(raw.length);
 for(let i=0;i<raw.length;i+=3){
  const lum=.2126*raw[i]+.7152*raw[i+1]+.0722*raw[i+2];
  const bg=.2126*local[i]+.7152*local[i+1]+.0722*local[i+2];
  // Retain broad structure, suppress only very sharp isolated peaks.
  const peak=Math.max(0,lum-bg),keep=1-.86*smooth(10,55,peak);
  for(let c=0;c<3;c++)opened[i+c]=Math.round(clamp(local[i+c]+(raw[i+c]-local[i+c])*keep,0,255));
 }
 // Two historical Jupiter images in the public panorama are replaced by adjacent diffuse sky.
 for(const [lon,lat] of [[13.4,-16.6],[69,-58.4]]){const cx=(.5-lon/360)*w,cy=(.5-lat/180)*h;const rx=Math.ceil(3*w/(360*Math.cos(lat*Math.PI/180))),ry=Math.ceil(3*h/180);for(let y=Math.max(0,Math.floor(cy-ry));y<Math.min(h,Math.ceil(cy+ry));y++)for(let x=Math.floor(cx-rx);x<Math.ceil(cx+rx);x++){const r=Math.hypot((x-cx)/rx,(y-cy)/ry);if(r>=1)continue;const i=(y*w+(x+w)%w)*3,j=(y*w+(x+rx*2+w)%w)*3;const a=1-smooth(.6,1,r);for(let c=0;c<3;c++)opened[i+c]=Math.round(opened[i+c]*(1-a)+opened[j+c]*a)}}
 const blurred=await sharp(opened,{raw:{width:w,height:h,channels:3}}).blur(1.25).raw().toBuffer();
 const hist=new Uint32Array(256);for(let i=0;i<blurred.length;i+=3)hist[Math.round(.2126*blurred[i]+.7152*blurred[i+1]+.0722*blurred[i+2])]++;
 function percentile(p){let n=0;for(let i=0;i<256;i++){n+=hist[i];if(n>=w*h*p)return i}return 255}
 const black=Math.max(0,percentile(.25)-2),white=Math.max(black+35,percentile(.999));
 for(let i=0;i<blurred.length;i+=3){
  const lum=.2126*blurred[i]+.7152*blurred[i+1]+.0722*blurred[i+2];
  // Soft toe and shoulder; no contrast clipping and no artificial square islands.
  const q=Math.max(0,(lum-black)/(white-black));
  const level=(q*q/(q+.035))/(1+.45*q);
  const k=lum>0?255*level/lum:0;
  for(let c=0;c<3;c++)blurred[i+c]=Math.round(clamp(blurred[i+c]*k,0,255));
 }
 await save("milkyway-natural-v2.webp",await sharp(blurred,{raw:{width:w,height:h,channels:3}}).webp({quality:96,effort:5,smartSubsample:true}).toBuffer());
 console.log("[planetarium] sky 4096x2048, levels",black,white);
}
// Radiance RGBE scanline RLE decoder; fixed source is a standard -Y +X panorama.
function decodeHDR(buf){let pos=0;function line(){const e=buf.indexOf(10,pos);if(e<0)throw Error("HDR header");const s=buf.toString("ascii",pos,e).trim();pos=e+1;return s}
 if(!line().startsWith("#?"))throw Error("HDR magic");let l;do{l=line()}while(l!=="");
 const m=line().match(/^-Y (\d+) \+X (\d+)$/);if(!m)throw Error("HDR orientation");
 const h=Number(m[1]),w=Number(m[2]);if(w!==2048||h!==1024)throw Error("Unexpected HDR dimensions");
 const pixels=Buffer.alloc(w*h*3),row=new Uint8Array(w*4);
 for(let y=0;y<h;y++){if(buf[pos++]!==2||buf[pos++]!==2||((buf[pos++]<<8)|buf[pos++])!==w)throw Error("HDR scanline");
 for(let c=0;c<4;c++){let x=0;while(x<w){const count=buf[pos++];if(!count)throw Error("HDR RLE");if(count>128){const n=count-128,v=buf[pos++];if(x+n>w)throw Error("HDR run");row.fill(v,c*w+x,c*w+x+n);x+=n}else{if(x+count>w||pos+count>buf.length)throw Error("HDR literal");row.set(buf.subarray(pos,pos+count),c*w+x);pos+=count;x+=count}}}
 for(let x=0;x<w;x++){const e=row[3*w+x],scale=e?Math.pow(2,e-136):0;for(let c=0;c<3;c++){const v=row[c*w+x]*scale;pixels[(y*w+x)*3+c]=Math.round(255*Math.pow(clamp(v/(v+.35)),1/2.2))}}}
 return {pixels,w,h};
}
async function land(){const b=await source("https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/evening_field_2k.hdr","53d86ba493334b860a3b33efbfd3da738c70c33697d934096c595d4d6063059f",process.env.WSS_LAND_SOURCE);const {pixels,w,h}=decodeHDR(b);await save("evening-field.webp",await sharp(pixels,{raw:{width:w,height:h,channels:3}}).webp({quality:88,effort:4}).toBuffer());console.log("[planetarium] landscape 2048x1024")}
const outcomes=await Promise.allSettled([sky(),land()]);
for(const r of outcomes)if(r.status==="rejected"){console.warn("[planetarium] photo asset unavailable; viewer will use its fallback:",r.reason.message);if(process.env.WSS_REQUIRE_PHOTOS==="1")process.exitCode=1}
