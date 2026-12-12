import {cameraPose,type CameraPose} from "./geometry";

export function followAim(p:CameraPose, az:number, alt:number, first:boolean, elapsedMs=1000/60) {
  if(!Number.isFinite(az)||!Number.isFinite(alt)||Math.abs(alt)>90)return p;
  const delta=Math.abs(alt)>88 ? 0 : ((az-p.az+540)%360+360)%360-180;
  const distance=Math.hypot(delta,alt-p.alt);
  if(!first && distance<.055)return p;
  // Keep the response time consistent on 60, 90 and 120 Hz screens.
  const tau=Math.max(12,40-distance*1.6);
  const smoothing=first ? 1 : -Math.expm1(-Math.min(100,Math.max(1,elapsedMs))/tau);
  return cameraPose(p.az+delta*smoothing,p.alt+(alt-p.alt)*smoothing,p.fov);
}
