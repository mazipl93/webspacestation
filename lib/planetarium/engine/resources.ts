import {MiB,resourceProfile,textureBytes,type ResourceProfile} from "./quality";
export type DeviceHints={mobile:boolean;memory?:number;saveData?:boolean;maxTextureSize:number};
export function engineBudget(device:DeviceHints){
 const low=device.saveData||(device.memory??8)<=2;
 const totalMiB=low?160:device.mobile?288:640;
 const skyMiB=low?24:device.mobile?48:176,landMiB=low?16:device.mobile?32:48,bodyMiB=low?12:device.mobile?24:48;
 const frameMiB=low?32:device.mobile?56:80,geometryMiB=16;
 const photoMiB=totalMiB-skyMiB-landMiB-bodyMiB-frameMiB-geometryMiB;
 const base=resourceProfile(device);
 const photo:ResourceProfile={...base,textureBudget:Math.min(base.textureBudget,photoMiB*MiB)};
 return {total:totalMiB*MiB,sky:skyMiB*MiB,land:landMiB*MiB,bodies:bodyMiB*MiB,frame:frameMiB*MiB,geometry:geometryMiB*MiB,photo,low:!!low};
}
export function fitTexture(width:number,height:number,budget:number,maxSize:number,faces=1){
 const scale=Math.min(1,maxSize/Math.max(width,height),Math.sqrt(budget/(width*height*4*4/3*faces)));
 return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}
export function framePixelRatio(width:number,height:number,deviceRatio:number,frameBudget:number,scale=1){
 // Approximate 24 bytes/pixel for colour/depth/antialias attachments; actual driver allocations vary.
 const cap=Math.min(4200000,frameBudget/24);
 return Math.max(.25,Math.min(2,Math.max(1,deviceRatio),Math.sqrt(cap/Math.max(1,width*height)))*scale);
}
export class FrameMeter{
 private last=0;private lastAdjust=0;private samples:number[]=[];private intervals:number[]=[];private slow=0;private fast=0;
 scale=1;
 record(start:number,end:number){
  const cost=Math.max(0,end-start),delta=this.last?start-this.last:0;this.last=start;
  this.samples.push(cost);if(this.samples.length>60)this.samples.shift();
  if(delta<=0||delta>150){this.intervals=[];this.slow=0;this.fast=0;return false}
  this.intervals.push(delta);if(this.intervals.length>60)this.intervals.shift();
  if(delta>25||cost>18){this.slow++;this.fast=0}else if(delta<20&&cost<10){this.fast++;this.slow=0}else{this.slow=0;this.fast=0}
  if(start-this.lastAdjust<1500)return false;
  const previous=this.scale;
  if(this.slow>=12)this.scale=Math.max(.65,this.scale-.1);
  else if(this.fast>=45)this.scale=Math.min(1,this.scale+.05);
  if(previous!==this.scale){this.lastAdjust=start;this.slow=0;this.fast=0;return true}return false;
 }
 resetActivity(){this.last=0;this.intervals=[];this.slow=0;this.fast=0}
 stats(now:number){
  const sorted=[...this.samples].sort((a,b)=>a-b),active=this.intervals.length>=5&&now-this.last<250;
  return {cpuMs:sorted.length?sorted.reduce((a,b)=>a+b,0)/sorted.length:0,p95Ms:sorted[Math.max(0,Math.ceil(sorted.length*.95)-1)]??0,activeFps:active?1000/(this.intervals.reduce((a,b)=>a+b,0)/this.intervals.length):null,renderScale:this.scale};
 }
}
export {textureBytes};
