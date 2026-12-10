// Platform-neutral public asset address resolver. No storage credentials here.
export function createAssetResolver(base="/planetarium"){
 const root=base.trim().replace(/\/+$/,"");
 if(!(root.startsWith("/")&&!root.startsWith("//")&&!/[?#\\]/.test(root))&&!/^https:\/\/[^\s/?#]+(?:\/[^?#]*)?$/.test(root))throw Error("Invalid WSS asset base");
 return (key:string)=>{
  if(!key||key.startsWith("/")||key.split("/").some(part=>!part||part==="."||part===".."||! /^[A-Za-z0-9._-]+$/.test(part)))throw Error("Invalid WSS asset key");
  return root+"/"+key;
 };
}
let resolve=createAssetResolver();
export function configureAssetBase(base?:string){resolve=createAssetResolver(base||"/planetarium")}
export function assetUrl(key:string){return resolve(key)}
