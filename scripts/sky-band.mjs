import sharp from "sharp";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
export async function buildSkyBand(root){
 const sourcePath=path.join(root,"sky/nasa-milkyway-8k.webp");
 let source;
 try{source=await readFile(sourcePath)}catch(e){
  if(e.code!=="ENOENT"||!process.env.WSS_VERIFIED_ALPHA23_RECEIPT)throw e;
  const receipt=JSON.parse(await readFile(process.env.WSS_VERIFIED_ALPHA23_RECEIPT,"utf8"));
  const key="sky/nasa-band-6k.webp",band=await readFile(path.join(root,key));
  if(receipt.apkSha256!=="88fa9a9f1b7f4de04f2736fac65628fe04d464172af5e2bd41d04ffe4221df90"||!/^v1-[a-f0-9]{24}$/.test(receipt.originalRelease)||createHash("sha256").update(band).digest("hex")!==receipt.files?.[key])throw Error("Unverified ALPHA.23 sky band");
  const meta=await sharp(band).metadata();if(meta.width!==6144||meta.height!==1408)throw Error("Unexpected compact sky dimensions");
  console.log("Reuse identical verified ALPHA.23 Milky Way band",receipt.originalRelease);return;
 }
 if(createHash("sha256").update(source).digest("hex")!=="55e4c7fbfc2ccfdee100b421ea4015c32baa22de9be73b483def8e0ea7deabee")throw Error("Sky panorama mismatch");
 // Preserve galactic longitude and the full visible latitude range (+/-41.25°).
 await sharp(source).resize(6144,3072).extract({left:0,top:832,width:6144,height:1408})
   .webp({quality:94,effort:5}).toFile(path.join(root,"sky/nasa-band-6k.webp"));
}
