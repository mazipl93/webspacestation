import {endpoint,alpacaValue,synscanValues,skyProjection,demoMount,alpacaMount,synscanMount,targetBlock,angularDistance} from "../lib/planetarium/telescope/core.mjs";

let now=1000000,ctx={time:now,speed:1,lat:54,lon:18,sunAlt:-20,sunAz:0,target:{name:"M42",ra:5.5,dec:-5,raDate:5.52,decDate:-5.1,az:180,alt:30}};
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const rejected=async(fn,msg)=>{let failed=false;try{await fn()}catch{failed=true}assert(failed,msg)};
assert(endpoint("192.168.1.10",32323).port===32323,"local IPv4");
await rejected(()=>endpoint("8.8.8.8",80),"public IP rejected");
await rejected(()=>endpoint("192.168.001.2",80),"ambiguous IP rejected");
await rejected(()=>endpoint("127.0.0.1",65536),"invalid port rejected");
assert(alpacaValue('{"ErrorNumber":0,"Value":true}')===true,"Alpaca response");
await rejected(()=>alpacaValue('{"ErrorNumber":1024,"Value":true}'),"Alpaca error");
assert(synscanValues("Ok,TrackingGet,1","TrackingGet",1)[0]===1,"SynScan response");
await rejected(()=>synscanValues("Ok,SlewingGet,1","TrackingGet",1),"mismatched command");
await rejected(()=>synscanValues("Ok,TrackingGet,","TrackingGet",1),"empty value");
assert(skyProjection(180,30,{az:180,alt:30,fov:65},1).x===50,"center projection");
assert(skyProjection(0,0,{az:180,alt:0,fov:65},1)===null,"back hemisphere");
const d=demoMount(()=>({az:180,alt:30}),()=>({ra:5.5,dec:-5}),()=>now);
let s=await d.read(ctx);assert(!s.tracking&&!s.slewing,"demo initial");
assert(targetBlock({...ctx,target:{...ctx.target,alt:-1}},s,now)==="horizon","horizon interlock");
assert(targetBlock({...ctx,sunAz:180,sunAlt:30},s,now)==="sun","sun interlock");
await d.goto(ctx);assert((await d.read(ctx)).slewing,"demo slew started");
now+=7000;s=await d.read(ctx);assert(s.tracking&&!s.slewing&&Math.abs(s.alt-30)<1e-8,"demo slew complete");
await d.abort();assert(!(await d.read(ctx)).tracking,"demo abort");
await d.park();assert((await d.read(ctx)).parked,"park");await rejected(()=>d.goto(ctx),"park interlock");await d.unpark();
const calls=[],values={name:"Alpaca Telescope Simulator",connected:true,canslewasync:true,cansettracking:true,canpark:true,canunpark:true,rightascension:5,declination:20,azimuth:180,altitude:30,tracking:true,slewing:false,atpark:false,equatorialsystem:2,sitelatitude:54,sitelongitude:18};
const transport=async r=>{calls.push(r);return JSON.stringify({ErrorNumber:0,Value:values[r.member]})};
const ep=endpoint("127.0.0.1",32323),a=alpacaMount(transport,ep,false,()=>now);
s=await a.read(ctx);assert(!s.control,"real mount read-only");await rejected(()=>a.goto({...ctx,time:now}),"real movement blocked");assert(!calls.some(c=>c.method==="PUT"),"no physical write");
const sim=alpacaMount(transport,ep,true,()=>now);s=await sim.read(ctx);assert(s.control,"simulator control");
assert(targetBlock({...ctx,time:now,speed:60},s,now)==="time","real-time interlock");
assert(targetBlock({...ctx,time:now,lat:10},s,now)==="site","site interlock");
await sim.goto({...ctx,time:now});assert(calls.some(c=>c.member==="slewtocoordinatesasync"&&c.args.RightAscension===5.5),"J2000 slew");
values.equatorialsystem=1;await sim.goto({...ctx,time:now});assert(calls.some(c=>c.member==="slewtocoordinatesasync"&&c.args.RightAscension===5.52),"date-frame simulator slew");
await sim.abort();assert(calls.some(c=>c.member==="abortslew"),"abort");
values.name="Physical mount";await rejected(()=>alpacaMount(transport,ep,true).read(ctx),"sim identity gate");
const sy=await synscanMount(async r=>"Ok,"+r.member+","+(r.member==="RightAscensionDeclinationGet"?"5,-20":r.member==="AzimuthAltitudeGet"?"180,30":"0"),endpoint("127.0.0.1",11881)).read(ctx);
assert(!sy.control&&sy.alt===30&&sy.ra===5,"SynScan monitoring");
console.log("Telescope core: endpoints, protocol parsing, projection, simulator, command isolation, frame/site/time/sun/horizon and emergency stop passed");

 // Moving mock sky: samples between slow polls must use their own frame time.
 // Pointing is held independently of the selected object, and Stop freezes it.
 const moving=(ra,dec,c)=>({az:((ra*15+(c.time??0)/240000)%360+360)%360,alt:dec});
 const inverse=(az,alt,c)=>({ra:(((az-(c.time??0)/240000)%360+360)%360)/15,dec:alt});
 now=1000000;const anchor={...ctx,time:now,target:{...ctx.target,ra:10,dec:30,az:154.1666666667,alt:30}};
 const mount=demoMount(moving,inverse,()=>now);
 await mount.goto(anchor);now+=7000;
 const initial=mount.sample(anchor);assert(initial.tracking&&!initial.slewing,"continuous model slew complete");
 for(const speed of [1,60,600,-600]){
  for(let i=0;i<60;i++){
   const frame={...anchor,time:anchor.time+i*16.667*speed,speed,target:{...anchor.target,ra:18,dec:40}};
   const v=mount.sample(frame),expected=moving(10,30,frame);
   assert(angularDistance(v.az,v.alt,expected.az,expected.alt)*3600<1e-6,"exact frame sample independent of selected target");
   const p=skyProjection(v.az,v.alt,{az:expected.az,alt:expected.alt,fov:.001},.45);
   assert(p&&Math.abs(p.x-50)<1e-6&&Math.abs(p.y-50)<1e-6,"minimum FOV projection");
  }
 }
 const stopFrame={...anchor,time:anchor.time+90000};const before=mount.sample(stopFrame);
 await mount.track(false,stopFrame);
 const stopped=mount.sample({...stopFrame,time:stopFrame.time+180000});
 assert(angularDistance(before.az,before.alt,stopped.az,stopped.alt)<1e-10,"stop freezes az/alt");
 await mount.track(true,stopFrame);const resuming=mount.sample({...stopFrame,time:stopFrame.time+60000});assert(angularDistance(stopped.az,stopped.alt,resuming.az,resuming.alt)>.01,"resume follows sky");
 const abortFrame={...stopFrame,time:stopFrame.time+65000},beforeAbort=mount.sample(abortFrame);await mount.abort(abortFrame);const afterAbort=mount.sample({...abortFrame,time:abortFrame.time+100000});
 assert(angularDistance(beforeAbort.az,beforeAbort.alt,afterAbort.az,afterAbort.alt)<1e-10,"abort freezes exact frame");
 assert(Math.abs(angularDistance(10,30,10,30+1/3600)*3600-1)<1e-8,"arcsecond precision");
 console.log("ALPHA.28: synchronized frame samples at 1x/60x/600x/reverse, 0.001° zoom, independent target, stop/resume and arcsecond distance passed");
