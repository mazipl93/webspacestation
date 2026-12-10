import "server-only";
import {unstable_cache} from "next/cache";
import {parseXray,parseFlares,parseRegions,parseAlerts,type SolarActivity} from "./solar-activity";
const BASE="https://services.swpc.noaa.gov";
async function get(path:string,ttl:number):Promise<unknown>{
 try{const r=await fetch(BASE+path,{next:{revalidate:ttl},signal:AbortSignal.timeout(9000)});if(!r.ok)return null;return await r.json()}catch{return null}
}
async function load():Promise<SolarActivity>{
 const [xray,flares,regions,alerts]=await Promise.all([
 get("/json/goes/primary/xrays-6-hour.json",300),get("/json/goes/primary/xray-flares-latest.json",300),
 get("/json/solar_regions.json",900),get("/products/alerts.json",300)]);
 const data={xray:parseXray(xray),flares:parseFlares(flares),regions:parseRegions(regions),alerts:parseAlerts(alerts),updatedAt:new Date().toISOString()};
 if(data.xray===null&&data.flares===null&&data.regions===null&&data.alerts===null)throw Error("NOAA solar feeds unavailable");
 return data;
}
export const getSolarActivity=unstable_cache(load,["aurora-solar-activity-v1"],{revalidate:300});
