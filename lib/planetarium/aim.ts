import {cameraPose,type CameraPose} from "./geometry";

export function followAim(p:CameraPose, az:number, alt:number, first:boolean, elapsedMs=1000/60) {
  if(!Number.isFinite(az)||!Number.isFinite(alt)||Math.abs(alt)>90)return p;
  const delta=Math.abs(alt)>88 ? 0 : ((az-p.az+540)%360+360)%360-180;
  const distance=Math.hypot(delta,alt-p.alt);
  if(!first && distance<Math.max(.004,Math.min(.055,p.fov*.0013)))return p;
  // Keep the response time consistent on 60, 90 and 120 Hz screens.
  const speed=distance/Math.max(12,p.fov);
  const tau=14+38/(1+speed*speed*390);
  const smoothing=first ? 1 : -Math.expm1(-Math.min(100,Math.max(1,elapsedMs))/tau);
  return cameraPose(p.az+delta*smoothing,p.alt+(alt-p.alt)*smoothing,p.fov);
}
