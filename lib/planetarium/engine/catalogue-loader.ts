import type {AssetTransport} from "./platform";
import {parseStarRows,parseDeepStarRows,type StarRow} from "../star-catalogue";
import {parseStarManifest,type StarManifest} from "./star-pages";
import {parseLibrary,type OpticalLibrary} from "./library";
export type SupplementalCatalogue={rows:StarRow[];manifest:StarManifest|null;faintError:boolean;deepError:boolean};
export function createCatalogueLoader(transport:AssetTransport){
 async function json(key:string,signal:AbortSignal,timeoutMs=20000){
  const ctl=new AbortController(),cancel=()=>ctl.abort();
  if(signal.aborted)cancel();else signal.addEventListener("abort",cancel,{once:true});
  const timer=setTimeout(cancel,timeoutMs);
  try{const response=await transport.fetch(transport.assetUrl(key),{signal:ctl.signal,credentials:"same-origin"});if(!response.ok)throw Error("HTTP "+response.status);if(response.headers.get("content-type")?.includes("text/html"))throw Error("Received HTML instead of catalogue JSON (check private port authentication)");const value:unknown=await response.json();if(ctl.signal.aborted)throw Error("Cancelled");return value}
  catch(e){throw Error(key+": "+(ctl.signal.aborted?(signal.aborted?"cancelled":"request timeout"):e instanceof Error?e.message:String(e)))}
  finally{clearTimeout(timer);signal.removeEventListener("abort",cancel)}
 }
 async function deep(signal:AbortSignal):Promise<{manifest:StarManifest|null;rows:StarRow[]}>{
  try{const m=parseStarManifest(await json("stars/index.json",signal));if(!m)throw Error("Invalid star manifest");return {manifest:m,rows:[]}}
  catch{if(signal.aborted)throw Error("Catalogue cancelled");return {manifest:null,rows:parseDeepStarRows(await json("stars-hyg-v41-deep.json",signal))}}
 }
 return {
  async base(signal:AbortSignal){return parseStarRows(await json("stars-hyg-v41.json",signal))},
  async supplemental(base:StarRow[],signal:AbortSignal):Promise<SupplementalCatalogue>{
   const [f,d]=await Promise.allSettled([json("stars-hyg-v41-faint.json",signal).then(v=>parseStarRows(v,true)),deep(signal)]);
   if(signal.aborted)throw Error("Catalogue cancelled");
   return {rows:base.concat(f.status==="fulfilled"?f.value:[],d.status==="fulfilled"?d.value.rows:[]),manifest:d.status==="fulfilled"?d.value.manifest:null,faintError:f.status==="rejected",deepError:d.status==="rejected"};
  },
  async optical(signal:AbortSignal):Promise<OpticalLibrary>{const library=parseLibrary(await json("optical/library.json",signal,12000));if(!library)throw Error("Invalid optical library");return library}
 };
}
