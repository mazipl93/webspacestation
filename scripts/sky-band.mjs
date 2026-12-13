import sharp from "sharp";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
export async function buildSkyBand(root){
 const source=await readFile(path.join(root,"sky/nasa-milkyway-8k.webp"));
 if(createHash("sha256").update(source).digest("hex")!=="55e4c7fbfc2ccfdee100b421ea4015c32baa22de9be73b483def8e0ea7deabee")throw Error("Sky panorama mismatch");
 // Preserve galactic longitude and the full visible latitude range (+/-41.25°).
 await sharp(source).resize(6144,3072).extract({left:0,top:832,width:6144,height:1408})
   .webp({quality:94,effort:5}).toFile(path.join(root,"sky/nasa-band-6k.webp"));
}
