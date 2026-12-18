export type PositionIssue="permission"|"disabled"|"timeout"|"services"|"unavailable";
export class PositionError extends Error{
 constructor(readonly issue:PositionIssue){super(issue);this.name="PositionError"}
}
export function positionIssue(error:unknown):PositionIssue{
 if(error instanceof PositionError)return error.issue;
 const code=(error as {code?:unknown}|null)?.code;
 if(code===1||code==="OS-PLUG-GLOC-0003"||code==="OS-PLUG-GLOC-0008"||code==="OS-PLUG-GLOC-0018")return "permission";
 if(code==="OS-PLUG-GLOC-0007"||code==="OS-PLUG-GLOC-0009"||code==="OS-PLUG-GLOC-0016"||code==="OS-PLUG-GLOC-0017")return "disabled";
 if(code===3||code==="OS-PLUG-GLOC-0010")return "timeout";
 if(code==="OS-PLUG-GLOC-0014"||code==="OS-PLUG-GLOC-0015")return "services";
 return "unavailable";
}
type Permission={location:string;coarseLocation:string};
type Fix={coords:{latitude:number;longitude:number;accuracy?:number}};
type Provider={
 checkPermissions():Promise<Permission>;
 requestPermissions(options:{permissions:("location"|"coarseLocation")[]}):Promise<Permission>;
 getCurrentPosition(options:{enableHighAccuracy:boolean;timeout:number;maximumAge:number}):Promise<Fix>;
};
async function bounded<T>(promise:Promise<T>,ms:number):Promise<T>{
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{return await Promise.race([promise,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new PositionError("timeout")),ms)})])}
 finally{if(timer!==undefined)clearTimeout(timer)}
}
export async function nativeDevicePosition(provider:Provider,ask:boolean){
 let permission=await provider.checkPermissions();
 // Request both fine and coarse via the location alias; Android may grant only approximate.
 // Do not request permission on automatic refresh.
 if(ask&&permission.location!=="granted"&&(permission.coarseLocation!=="granted"||permission.location==="prompt")){
  permission=await provider.requestPermissions({permissions:["location"]});
 }
 if(permission.location!=="granted"&&permission.coarseLocation!=="granted")throw new PositionError("permission");
 const precise=permission.location==="granted";
 const read=async(high:boolean,timeout:number)=>{
  const result=await bounded(provider.getCurrentPosition({enableHighAccuracy:high,timeout,maximumAge:60000}),timeout+1500);
  const {latitude:lat,longitude:lon,accuracy}=result.coords;
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw new PositionError("unavailable");
  return {lat,lon,...(typeof accuracy==="number"&&Number.isFinite(accuracy)&&accuracy>=0?{accuracy}:{})};
 };
 if(precise){
  try{return await read(true,10000)}
  catch(e){const issue=positionIssue(e);if(issue!=="timeout"&&issue!=="unavailable")throw e}
 }
 return read(false,12000);
}
