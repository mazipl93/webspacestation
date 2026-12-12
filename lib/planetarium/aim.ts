import {cameraPose,type CameraPose} from "./geometry";

export function followAim(p:CameraPose, az:number, alt:number, first:boolean) {
  if(!Number.isFinite(az)||!Number.isFinite(alt)||Math.abs(alt)>90)return p;
  const delta=Math.abs(alt)>88 ? 0 : ((az-p.az+540)%360+360)%360-180;
  const distance=Math.hypot(delta,alt-p.alt);
  if(!first && distance<.1)return p;
  const smoothing=first ? 1 : Math.min(.78,.21+distance*.025);
  return cameraPose(p.az+delta*smoothing,p.alt+(alt-p.alt)*smoothing,p.fov);
}
