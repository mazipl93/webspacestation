import type * as THREE from "three";
import {fitTexture,textureBytes} from "./resources";
function dims(image:HTMLImageElement|HTMLCanvasElement|ImageBitmap){return {width:"naturalWidth" in image?image.naturalWidth:image.width,height:"naturalHeight" in image?image.naturalHeight:image.height}}
type Source=HTMLImageElement|HTMLCanvasElement|ImageBitmap;
export function estimatedTextureBytes(texture:THREE.Texture|undefined|null){
 if(!texture)return 0;const images=(Array.isArray(texture.image)?texture.image:[texture.image]) as Source[];
 return images.reduce((sum,img)=>{if(!img)return sum;const {width,height}=dims(img);return sum+(width&&height?textureBytes(width,height):0)},0);
}
/** Resize before first GPU upload; no astronomical resampling of WCS tiles. */
export function fitTextureImage(texture:THREE.Texture,budget:number,maxSize:number){
 const cube=Array.isArray(texture.image),images=(cube?texture.image:[texture.image]) as Source[];
 const resized=images.map(img=>{const {width,height}=dims(img),fit=fitTexture(width,height,budget,maxSize,images.length);if(fit.width===width&&fit.height===height)return img;
 const canvas=document.createElement("canvas");canvas.width=fit.width;canvas.height=fit.height;const ctx=canvas.getContext("2d");if(!ctx)throw Error("No texture resampler");ctx.drawImage(img,0,0,fit.width,fit.height);return canvas});
 texture.image=cube?resized:resized[0];texture.needsUpdate=true;return texture;
}
