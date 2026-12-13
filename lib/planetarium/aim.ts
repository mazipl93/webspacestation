import {cameraPose,type CameraPose} from "./geometry";

export function followAim(p:CameraPose, az:number, alt:number, first:boolean, elapsedMs=1000/60) {
  if(!Number.isFinite(az)||!Number.isFinite(alt)||Math.abs(alt)>90)return p;
  const delta=Math.abs(alt)>88 ? 0 : ((az-p.az+540)%360+360)%360-180;
  const distance=Math.hypot(delta,alt-p.alt);
  if(!first && distance<Math.max(.004,Math.min(.055,p.fov*.0013)))return p;
  // Keep the response time consistent on 60, 90 and 120 Hz screens.
  const speed=distance/Math.max(12,p.fov);
  const tau=16+85/(1+speed*speed*780);
  const smoothing=first ? 1 : -Math.expm1(-Math.min(100,Math.max(1,elapsedMs))/tau);
  return cameraPose(p.az+delta*smoothing,p.alt+(alt-p.alt)*smoothing,p.fov);
}

// A single bad sample must not spin the camera. A sustained turn still wins.
export function headingGuard(){
 let accepted:number|undefined,last=-Infinity,since:number|undefined;
 return (az:number,alt:number,now:number)=>{
  if(!Number.isFinite(az+alt+now)||Math.abs(alt)>90)return false;
  if(accepted!==undefined&&now-last<250&&Math.abs(((az-accepted+540)%360+360)%360-180)>95){
   since??=now;
   if(now-since<110)return false;
  }
  since=undefined;accepted=az;last=now;return true;
 };
}
