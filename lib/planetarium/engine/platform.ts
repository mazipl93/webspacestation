import {createAssetResolver} from "./assets";
import type {DeviceHints} from "./resources";
export type AssetTransport={
 readonly assetUrl:(key:string)=>string;
 readonly fetch:(input:RequestInfo|URL,init?:RequestInit)=>Promise<Response>;
};
export type PlatformOptions={assetBase?:string;infraredBase?:string;fetch?:AssetTransport["fetch"];device?:Partial<Omit<DeviceHints,"maxTextureSize">>};
export interface ObservatoryPlatform extends AssetTransport{
 readonly infraredBase?:string;
 deviceHints(maxTextureSize:number):DeviceHints;
 pixelRatio():number;
 now():number;
 requestFrame(callback:FrameRequestCallback):number;
 cancelFrame(id:number):void;
 observeSize(host:HTMLElement,callback:()=>void):()=>void;
 isActive():boolean;
 onActiveChange(callback:(active:boolean)=>void):()=>void;
}
/** Browser/WebView adapter. Native shell can replace transport and lifecycle.
 * Three.js renderer still requires DOM and WebGL.
 */
export function createBrowserPlatform(options:PlatformOptions={}):ObservatoryPlatform{
 const resolve=createAssetResolver(options.assetBase);
 const infraredBase=options.infraredBase?.trim().replace(/\/+$/,"");
 if(infraredBase&&!/^https:\/\/[^\s/?#]+(?:\/[^?#]*)?$/.test(infraredBase))throw Error("Invalid IR base");
 return {
  assetUrl:resolve,infraredBase,fetch:options.fetch??((input,init)=>globalThis.fetch(input,init)),
  deviceHints:maxTextureSize=>{const n=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};return {mobile:window.matchMedia("(pointer: coarse)").matches||window.innerWidth<700,memory:n.deviceMemory,saveData:n.connection?.saveData,...options.device,maxTextureSize}},
  pixelRatio:()=>window.devicePixelRatio||1,now:()=>performance.now(),
  requestFrame:cb=>window.requestAnimationFrame(cb),cancelFrame:id=>window.cancelAnimationFrame(id),
  observeSize:(host,cb)=>{if(typeof ResizeObserver!=="undefined"){const observer=new ResizeObserver(cb);observer.observe(host);return()=>observer.disconnect()}window.addEventListener("resize",cb);cb();return()=>window.removeEventListener("resize",cb)},
  isActive:()=>!document.hidden,
  onActiveChange:cb=>{const sync=()=>cb(!document.hidden),hide=()=>cb(false);document.addEventListener("visibilitychange",sync);window.addEventListener("pagehide",hide);window.addEventListener("pageshow",sync);return()=>{document.removeEventListener("visibilitychange",sync);window.removeEventListener("pagehide",hide);window.removeEventListener("pageshow",sync)}}
 };
}
