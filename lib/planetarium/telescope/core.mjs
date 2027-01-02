// WSS telescope protocol core. No browser, Android, network or server dependencies.
const finite=(n,min,max)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
const wrap=n=>((n%360)+360)%360;
const rad=Math.PI/180;
const privateIPv4=host=>{
 if(typeof host!=="string"||!/^(\d{1,3}\.){3}\d{1,3}$/.test(host))return false;
 const a=host.split(".").map(Number);
 if(a.some((x,i)=>x>255||String(x)!==host.split(".")[i]))return false;
 return a[0]===10||a[0]===127||a[0]===192&&a[1]===168||a[0]===172&&a[1]>=16&&a[1]<=31||a[0]===169&&a[1]===254;
};
export function endpoint(host,port,device=0){
 if(!privateIPv4(host)||!Number.isInteger(port)||port<1||port>65535||!Number.isInteger(device)||device<0||device>255)throw Error("Enter a local IPv4 address, valid port and device number (0–255).");
 return {host,port,device};
}
export function alpacaValue(body){
 const v=JSON.parse(body);
 if(!v||!Number.isInteger(v.ErrorNumber)||v.ErrorNumber!==0)throw Error("Alpaca: "+String(v?.ErrorMessage||"invalid/error response").slice(0,180));
 return v.Value;
}
export function synscanValues(body,command,count){
 const a=body.trim().split(",");
 if(a[0]!=="Ok"||a[1]!==command||a.length!==count+2||a.slice(2).some(x=>!x.trim()||!Number.isFinite(Number(x))))throw Error("SynScan: invalid/error reply for "+command);
 return a.slice(2).map(Number);
}
function number(v,min,max){if(!finite(v,min,max))throw Error("Invalid mount coordinate or number");return v}
function bool(v){if(typeof v!=="boolean")throw Error("Invalid mount boolean");return v}
function synBool(v){if(v!==0&&v!==1)throw Error("Invalid SynScan boolean");return v===1}
export function angularDistance(a1,h1,a2,h2){
 // Haversine is numerically stable even at sub-arcsecond separations.
 const v=Math.sin((h1-h2)*rad/2)**2+Math.cos(h1*rad)*Math.cos(h2*rad)*Math.sin((a1-a2)*rad/2)**2;
 return 2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,v))))/rad;
}
export function targetBlock(ctx,state,now=Date.now()){
 const p=ctx.target;
 if(!p||p.movingId==="slonce"||!finite(p.ra,0,24)||p.ra===24||!finite(p.dec,-90,90)||!finite(p.alt,-90,90)||!finite(p.az,0,360))return "target";
 if(p.alt<5)return "horizon";
 if(!finite(ctx.sunAlt,-90,90)||!finite(ctx.sunAz,0,360)||angularDistance(p.az,p.alt,ctx.sunAz,ctx.sunAlt)<30)return "sun";
 if(state.parked)return "parked";
 if(state.slewing)return "slewing";
 if(!state.control)return "readonly";
 if(!state.canSlew)return "noSlew";
 if(state.mode!=="demo"){
  if(ctx.speed!==1||!finite(ctx.time,now-5000,now+5000))return "time";
  if(!finite(state.at,now-3000,now))return "stale";
  if(!finite(ctx.lat,-90,90)||!finite(ctx.lon,-180,180)||!finite(state.lat,-90,90)||!finite(state.lon,-180,180)||Math.abs(state.lat-ctx.lat)>.1||Math.abs(wrap(state.lon-ctx.lon+180)-180)>.1)return "site";
  if(state.frame!==2&&(state.frame!==1||!finite(p.raDate,0,24)||p.raDate===24||!finite(p.decDate,-90,90)))return "frame";
  if(!state.tracking)return "tracking";
 }
 return null;
}
export function skyProjection(az,alt,pose,aspect){
 if(!finite(az,0,360)||!finite(alt,-90,90)||!finite(aspect,.05,30))return null;
 const a=az*rad,h=alt*rad,b=pose.az*rad,e=pose.alt*rad;
 const v=[Math.cos(h)*Math.sin(a),Math.sin(h),-Math.cos(h)*Math.cos(a)];
 const f=[Math.cos(e)*Math.sin(b),Math.sin(e),-Math.cos(e)*Math.cos(b)];
 const r=[Math.cos(b),0,Math.sin(b)],u=[-Math.sin(e)*Math.sin(b),Math.cos(e),Math.sin(e)*Math.cos(b)];
 const dot=(x,y)=>x.reduce((s,n,i)=>s+n*y[i],0),z=dot(v,f),scale=Math.tan(pose.fov*rad/2);
 if(z<=0||scale<=0)return null;
 const x=dot(v,r)/(z*scale*aspect),y=dot(v,u)/(z*scale);
 return Math.abs(x)<=1&&Math.abs(y)<=1?{x:(1+x)*50,y:(1-y)*50}:null;
}
// The mount owns its pointing model. Rendering samples the same model at the sky's exact
// frame time, not the most recent (slow) telemetry poll. The selected object is never
// used to reposition an already tracking mount.
export function demoMount(horizontal,equatorial,clock=Date.now){
 let az=180,alt=25,tracking=false,parked=false,flight=null,tracked=null,lastContext=null;
 const sample=ctx=>{
  lastContext=ctx;
  const now=clock();
  if(flight){
   const f=Math.min(1,Math.max(0,(now-flight.start)/flight.duration));
   const k=f*f*(3-2*f),p=horizontal(flight.target.ra,flight.target.dec,ctx);
   az=wrap(flight.az+(wrap(p.az-flight.az+180)-180)*k);alt=flight.alt+(p.alt-flight.alt)*k;
   if(f===1){tracked=flight.target;flight=null;tracking=true}
  }else if(tracking&&tracked){const p=horizontal(tracked.ra,tracked.dec,ctx);az=p.az;alt=p.alt}
  const p=tracking&&tracked?tracked:equatorial(az,alt,ctx);
  return {mode:"demo",name:"WSS virtual mount",at:now,skyTime:ctx.time,az,alt,ra:p.ra,dec:p.dec,tracking,parked,slewing:!!flight,frame:2,lat:ctx.lat,lon:ctx.lon,control:true,canSlew:true,canTrack:true,canPark:true,canUnpark:true};
 };
 const read=async ctx=>sample(ctx);
 return {sample,read,async goto(ctx){const s=sample(ctx),blocked=targetBlock(ctx,s,clock());if(blocked)throw Error(blocked);const p=ctx.target;flight={target:{ra:p.ra,dec:p.dec},az,alt,start:clock(),duration:Math.min(6000,Math.max(1100,angularDistance(az,alt,p.az,p.alt)*36))};tracking=false},
 async track(on,ctx){const s=sample(ctx);if(parked||flight)throw Error("parked or slewing");if(on&&!tracking)tracked={ra:s.ra,dec:s.dec};tracking=on},
 async abort(ctx){if(ctx||lastContext)sample(ctx??lastContext);flight=null;tracking=false},
 async park(){flight=null;tracking=false;parked=true;az=0;alt=0},async unpark(){parked=false}};
}

const simulatorName=n=>n==="Alpaca Telescope Simulator";
export function alpacaMount(transport,ep,simulation=false,clock=Date.now){
 let name="",control=false,cap={canSlew:false,canTrack:false,canPark:false,canUnpark:false};
 const req=async(member,method="GET",args={})=>alpacaValue(await transport({protocol:"alpaca",...ep,member,method,args,simulator:simulation}));
 const get=k=>req(k);
 const put=async(k,args={})=>{if(!control)throw Error("readonly");if(!simulatorName(await get("name"))){control=false;throw Error("readonly")}return req(k,"PUT",args)};
 const read=async()=>{
  if(!name){
   const n=await get("name");if(typeof n!=="string"||!n.trim())throw Error("Invalid device name");
   if(simulation&&!simulatorName(n))throw Error("This device does not identify itself as a simulator.");
   control=simulation&&simulatorName(n);
   if(!bool(await get("connected"))){if(!control)throw Error("Connect and align the mount using its own controller first.");await put("connected",{Connected:true})}
   if(simulation){
    const capability=async k=>{
     try{return bool(await get(k))}
     catch{throw Error("Alpaca: "+k+" · GET failed")}
    };
    const [canSlew,canTrack,canPark,canUnpark]=await Promise.all(["canslewasync","cansettracking","canpark","canunpark"].map(capability));
    cap={canSlew,canTrack,canPark,canUnpark};
   }
   name=n.slice(0,120);
  }
  if(!bool(await get("connected")))throw Error("Mount disconnected.");
  const starts=[],ends=[];
  const timed=async(k,i)=>{
   starts[i]=clock();
   try{return await get(k)}catch(e){if(k==="trackingrate")return null;throw e}
   finally{ends[i]=clock()}
  };
  const [ra,dec,az,alt,tracking,slewing,parked,frame,lat,lon,rate]=await Promise.all(["rightascension","declination","azimuth","altitude","tracking","slewing","atpark","equatorialsystem","sitelatitude","sitelongitude","trackingrate"].map(timed));
  const at=Math.round((starts[0]+ends[0]+starts[1]+ends[1])/4);
  const span=Math.max(ends[0],ends[1])-Math.min(starts[0],starts[1]);
  return {mode:simulation?"alpaca-sim":"alpaca",name,at,span,rate:Number.isInteger(rate)?rate:null,ra:number(ra,0,24)%24,dec:number(dec,-90,90),az:number(az,0,360)%360,alt:number(alt,-90,90),tracking:bool(tracking),slewing:bool(slewing),parked:bool(parked),frame:number(frame,0,4),lat:number(lat,-90,90),lon:number(lon,-180,180),control,...cap};
 };
 return {read,async goto(ctx,refresh){const s=await read();if(refresh)ctx=refresh();const blocked=targetBlock(ctx,s,clock());if(blocked)throw Error(blocked);const p=ctx.target;await put("slewtocoordinatesasync",{RightAscension:s.frame===2?p.ra:p.raDate,Declination:s.frame===2?p.dec:p.decDate})},async track(on){const s=await read();if(!s.canTrack||s.parked||s.slewing)throw Error("Tracking unavailable");await put("tracking",{Tracking:on})},async abort(){await put("abortslew");if(cap.canTrack)await put("tracking",{Tracking:false})},async park(){if(!cap.canPark)throw Error("Parking unavailable");await put("park")},async unpark(){if(!cap.canUnpark)throw Error("Unparking unavailable");await put("unpark")}};
}
export function synscanMount(transport,ep,clock=Date.now){
 const get=async(k,n)=>synscanValues(await transport({protocol:"synscan",...ep,member:k,method:"GET",args:{},simulator:false}),k,n);
 return {async read(){
  const [[ra,dec],[az,alt],[tracking],[slewing],parked,frame,lat,lon]=await Promise.all([get("RightAscensionDeclinationGet",2),get("AzimuthAltitudeGet",2),get("TrackingGet",1),get("SlewingGet",1),get("AtParkGet",1).catch(()=>[null]),get("EquatorialSystemGet",1).catch(()=>[0]),get("SiteLatitudeGet",1).catch(()=>[null]),get("SiteLongitudeGet",1).catch(()=>[null])]);
  return {mode:"synscan",name:"SynScan",at:clock(),ra:number(ra,0,24)%24,dec:number(dec,-90,90),az:number(az,0,360)%360,alt:number(alt,-90,90),tracking:synBool(tracking),slewing:synBool(slewing),parked:parked[0]===null?false:synBool(parked[0]),parkUnknown:parked[0]===null,frame:number(frame[0],0,4),lat:lat[0]===null?null:number(lat[0],-90,90),lon:lon[0]===null?null:number(lon[0],-180,180),control:false,canSlew:false,canTrack:false,canPark:false,canUnpark:false};
 },async goto(){throw Error("readonly")},async track(){throw Error("readonly")},async abort(){throw Error("readonly")},async park(){throw Error("readonly")},async unpark(){throw Error("readonly")}};
}
