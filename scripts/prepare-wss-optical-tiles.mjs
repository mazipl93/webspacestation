// Reproducible, source-hash-matched image pyramid; 2 px gutters prevent texture edge seams.
import {readFile,mkdir,writeFile,rename,stat} from "node:fs/promises";
import {createHash} from "node:crypto";
import sharp from "sharp";
const rows=JSON.parse(await readFile("data/planetarium/optical-fields.json","utf8"));
const root="public/planetarium/optical",tile=512,pad=2;
const hash=b=>createHash("sha256").update(b).digest("hex");
let ok=0;
for(const field of rows){
 const dest=root+"/"+field.id,manifestPath=dest+"/tiles/index.json";
 try{
  const receipt=JSON.parse(await readFile(dest+"/source.json","utf8"));
  if(receipt.asset!==field.asset||receipt.download!==field.download||! /^[a-f0-9]{64}$/.test(receipt.sha256))throw Error("Missing current source receipt");
  const prefix=dest+"/tiles/"+receipt.sha256.slice(0,16);
  try{
   const p=JSON.parse(await readFile(manifestPath,"utf8"));
   if(p.schema!==1||p.asset!==field.asset||p.sha256!==receipt.sha256||p.tileSize!==tile||p.padding!==pad||p.levels.length!==2)throw Error("Stale manifest");
   for(const l of p.levels)for(let y=0;y<Math.ceil(l.height/tile);y++)for(let x=0;x<Math.ceil(l.width/tile);x++)if(!(await stat(prefix+"/"+l.size+"/"+x+"-"+y+".webp")).size)throw Error("Missing tile");
   console.log("[WSS tiles]",field.id,"cached");ok++;continue;
  }catch{}
  let source;try{source=await readFile(".next/wss-optical-originals/"+field.asset+".jpg");if(hash(source)!==receipt.sha256)throw Error("Mismatch")}catch{
   const r=await fetch(field.download,{signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error("HTTP "+r.status);source=Buffer.from(await r.arrayBuffer());if(source.length>25000000||hash(source)!==receipt.sha256)throw Error("Source changed; regenerate and recalibrate explicitly");
  }
  const levels=[];
  for(const size of [2048,4096]){
   const {data,info}=await sharp(source).resize({width:size,height:size,fit:"inside",withoutEnlargement:true}).toColourspace("srgb").removeAlpha().raw().toBuffer({resolveWithObject:true});
   const {width,height,channels}=info;const dir=prefix+"/"+size;await mkdir(dir,{recursive:true});
   for(let y=0;y<Math.ceil(height/tile);y++)for(let x=0;x<Math.ceil(width/tile);x++){
    const left=x*tile,top=y*tile,w=Math.min(tile,width-left),h=Math.min(tile,height-top),tw=w+2*pad,th=h+2*pad,b=Buffer.alloc(tw*th*channels);
    for(let j=0;j<th;j++)for(let i=0;i<tw;i++){const sx=Math.max(0,Math.min(width-1,left+i-pad)),sy=Math.max(0,Math.min(height-1,top+j-pad));const a=(sy*width+sx)*channels,z=(j*tw+i)*channels;for(let c=0;c<channels;c++)b[z+c]=data[a+c]}
    const out=await sharp(b,{raw:{width:tw,height:th,channels}}).webp({quality:96,effort:4,smartSubsample:true}).toBuffer();const name=dir+"/"+x+"-"+y+".webp";await writeFile(name+".tmp",out);await rename(name+".tmp",name);
   }
   levels.push({size,width,height});
  }
  const p={schema:1,asset:field.asset,sha256:receipt.sha256,tileSize:tile,padding:pad,levels};
  await writeFile(manifestPath+".tmp",JSON.stringify(p,null,2));await rename(manifestPath+".tmp",manifestPath);ok++;console.log("[WSS tiles]",field.id,"ready");
 }catch(e){console.warn("[WSS tiles]",field.id,e.message)}
}
console.log("[WSS tiles]",ok+"/"+rows.length,"pyramids ready");if(ok!==rows.length&&process.env.WSS_REQUIRE_OPTICAL==="1")process.exitCode=1;
