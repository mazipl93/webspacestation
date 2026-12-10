import {dragCamera,zoomCamera,type CameraPose} from "../geometry";
export type TouchPoint={x:number;y:number};
export function pinchPose(p:CameraPose,before:[TouchPoint,TouchPoint],after:[TouchPoint,TouchPoint],height:number){
 const distance=(v:[TouchPoint,TouchPoint])=>Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y);
 const delta=(key:"x"|"y")=>(after[0][key]+after[1][key]-before[0][key]-before[1][key])/2;
 const a=distance(before),b=distance(after);const moved=dragCamera(p,delta("x"),delta("y"),height);
 return a>4&&b>4?zoomCamera(moved,a/b):moved;
}
export function validLocation(lat:number,lon:number){return Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=-90&&lat<=90&&lon>=-180&&lon<=180}
