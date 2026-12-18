import {endpoint,alpacaValue,type Endpoint,type Transport} from "./core.mjs";

const reads=new Set(["name","connected","canslewasync","cansettracking","canpark","canunpark","rightascension","declination","azimuth","altitude","tracking","slewing","atpark","equatorialsystem","sitelatitude","sitelongitude","trackingrate"]);
const writes=new Set(["connected","tracking","slewtocoordinatesasync","abortslew","park","unpark"]);

// Only a user-entered LAN endpoint. Never forward a command through the WSS server.
export function browserAlpaca(ep:Endpoint,simulation:boolean,active:()=>boolean,networkError:string,send=fetch):Transport {
 const {host,port,device}=endpoint(ep.host,ep.port,ep.device);
 if(host.startsWith("169.254."))throw Error(networkError);
 const base="http://"+host+":"+port+"/api/v1/telescope/"+device+"/";
 let sequence=0;
 const request=async(member:string,method:"GET"|"PUT",args:Record<string,string|number|boolean>)=>{
  if(!active())throw Error("Cancelled");
  const params=new URLSearchParams({ClientID:"30",ClientTransactionID:String(++sequence)});
  for(const [k,v] of Object.entries(args))params.set(k,String(v));
  try{
   const response=await send(base+member+(method==="GET"?"?"+params:""),{
    method,body:method==="PUT"?params:undefined,signal:AbortSignal.timeout(4500),
    cache:"no-store",credentials:"omit",mode:"cors",redirect:"error",referrerPolicy:"no-referrer"
   });
   if(!response.ok)throw Error();
   const body=await response.text();
   if(body.length>65536)throw Error();
   return body;
  }catch{throw Error(networkError)}
 };
 return async r=>{
  if(r.protocol!=="alpaca"||host!==r.host||port!==r.port||device!==r.device)throw Error("Invalid endpoint");
  if(r.method==="GET"&&reads.has(r.member))return request(r.member,"GET",{});
  if(r.method!=="PUT"||!simulation||!r.simulator||!writes.has(r.member))throw Error("readonly");
  // Check again before each write in case the service at this IP has changed.
  const name=alpacaValue(await request("name","GET",{}));
  if(name!=="Alpaca Telescope Simulator")throw Error("OmniSim required");
  return request(r.member,"PUT",r.args);
 };
}
