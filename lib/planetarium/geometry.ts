export const RAD=Math.PI/180;
export const MIN_FOV=.000002;
export type CameraPose={az:number;alt:number;fov:number};
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export const wrap=(n:number)=>((n%360)+360)%360;
export function direction(alt:number,az:number):[number,number,number]{const a=alt*RAD,b=az*RAD;return [Math.cos(a)*Math.sin(b),Math.sin(a),-Math.cos(a)*Math.cos(b)]}
export function cameraPose(az:number,alt:number,fov:number):CameraPose{return {az:wrap(az),alt:clamp(alt,-89.5,89.5),fov:clamp(fov,MIN_FOV,100)}}
export function dragCamera(p:CameraPose,dx:number,dy:number,height:number){const scale=p.fov/Math.max(1,height);return cameraPose(p.az-dx*scale,p.alt+dy*scale,p.fov)}
export function zoomCamera(p:CameraPose,factor:number){return cameraPose(p.az,p.alt,p.fov*factor)}
export function eqVector(ra:number,dec:number):[number,number,number]{const a=ra*RAD,d=dec*RAD;return [Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)]}

export function canShowAltitude(alt:number,groundVisible:boolean){return !groundVisible||alt>=0}
