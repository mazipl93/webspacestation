// User-supplied osculating heliocentric elements in the J2000 ecliptic.
// Two-body propagation, not a JPL numerical ephemeris. Never imply precision
// beyond the chosen conservative validity interval.
import {AstroTime,Body,HelioVector,Observer,ObserverVector,RotateVector,Rotation_EQJ_EQD,EquatorFromVector,Horizon,Vector} from "astronomy-engine";
import {twoline2satrec} from "../../node_modules/satellite.js/dist/io.js";
import {propagate,gstime} from "../../node_modules/satellite.js/dist/propagation.js";
import {eciToEcf,ecfToLookAngles} from "../../node_modules/satellite.js/dist/transforms.js";
import type {SkyPosition,SkyObject} from "@/lib/astronomy/sky-types";

export type MinorOrbit={epochJD:number;q:number;e:number;i:number;node:number;arg:number;tpJD:number};
export type TleOrbit={line1:string;line2:string};
type MinorTarget={id:string;name:string;note:string;kind:"comet"|"asteroid";orbit:MinorOrbit;magnitude?:number};
type SatTarget={id:string;name:string;note:string;kind:"satellite";tle:TleOrbit;magnitude?:number};
export type MovingTarget=MinorTarget|SatTarget;
const RAD=Math.PI/180,DAY=86400000,J2000=2451545;
const GAUSSIAN_K=.01720209895;
const MU=GAUSSIAN_K*GAUSSIAN_K;
const minJD=2415020.5,maxJD=2488434.5;
function finite(v:unknown,lo:number,hi:number):v is number{return typeof v==="number"&&Number.isFinite(v)&&v>=lo&&v<=hi}
export function validateMinorOrbit(value:unknown,kind:"comet"|"asteroid"):MinorOrbit{
 if(!value||typeof value!=="object")throw Error("Brak elementów orbity.");
 const o=value as Partial<MinorOrbit>;
 if(!finite(o.epochJD,minJD,maxJD)||!finite(o.q,.01,1000)||!finite(o.e,0,kind==="asteroid"?.999999:5)||!finite(o.i,0,180)||!finite(o.node,0,360)||!finite(o.arg,0,360)||!finite(o.tpJD,minJD-365250,maxJD+365250))
  throw Error("Nieprawidłowe elementy orbity: epoka JD TDB, q w au, e oraz kąty w stopniach.");
 return {epochJD:o.epochJD,q:o.q,e:o.e,i:o.i,node:o.node%360,arg:o.arg%360,tpJD:o.tpJD};
}
export function asteroidElements(epochJD:number,a:number,e:number,i:number,node:number,arg:number,M:number):MinorOrbit{
 if(!finite(a,.01,1e5)||!finite(e,0,.999999)||!finite(M,0,360))throw Error("Nieprawidłowe a, e lub M.");
 return validateMinorOrbit({epochJD,q:a*(1-e),e,i,node,arg,tpJD:epochJD-(M%360)*RAD/(GAUSSIAN_K/a**1.5)},"asteroid");
}
const checksum=(line:string)=>Array.from(line.slice(0,68)).reduce((sum,c)=>sum+(c==="-"?1:/^[0-9]$/.test(c)?Number(c):0),0)%10===Number(line[68]);
function parseTle(value:unknown){
 if(!value||typeof value!=="object")throw Error("Wymagane dwie linie TLE.");
 const {line1,line2}=value as Partial<TleOrbit>;
 if(typeof line1!=="string"||typeof line2!=="string"||line1.length!==69||line2.length!==69||
 !/^1 [0-9]{5}[A-Z ] /.test(line1)||!/^2 [0-9]{5} /.test(line2)||! /^[ -~]+$/.test(line1)||! /^[ -~]+$/.test(line2)||
 line1.slice(2,7)!==line2.slice(2,7)||! /\d$/.test(line1)||! /\d$/.test(line2)||!checksum(line1)||!checksum(line2))
  throw Error("TLE: wymagane dwie 69-znakowe linie, ten sam numer NORAD i poprawne sumy kontrolne.");
 const ep=line1.slice(18,32),inc=Number(line2.slice(8,16)),ecc=Number("0."+line2.slice(26,33)),motion=Number(line2.slice(52,63));
 const year=Number(ep.slice(0,2)),full=year>=57?1900+year:2000+year,days=(Date.UTC(full+1,0,1)-Date.UTC(full,0,1))/DAY;
 if(!/^\d{5}\.\d{8}$/.test(ep)||!finite(Number(ep.slice(2)),1,days+1-1e-8)||!finite(inc,0,180)||! /^\d{7}$/.test(line2.slice(26,33))||!finite(ecc,0,.9999999)||!finite(motion,.01,20))
  throw Error("Nieprawidłowa epoka lub parametry orbitalne TLE.");
 const sat=twoline2satrec(line1,line2);
 const epoch=(sat.jdsatepoch-2440587.5)*DAY;
 if(sat.error||!Number.isFinite(epoch)||!Number.isFinite(sat.no)||sat.no<=0)throw Error("Nieprawidłowa orbita SGP4.");
 const state=propagate(sat,new Date(epoch));
 if(!state?.position||!Number.isFinite(state.position.x+state.position.y+state.position.z))throw Error("Nie można propagować TLE w epoce.");
 return {tle:{line1,line2},sat,epoch};
}
export function validateTleOrbit(value:unknown):TleOrbit{return parseTle(value).tle}
const tleCache=new Map<string,ReturnType<typeof parseTle>>();
function getTle(tle:TleOrbit){
 const key=tle.line1+"\n"+tle.line2;
 const cached=tleCache.get(key);if(cached)return cached;
 const parsed=parseTle(tle);if(tleCache.size>=200)tleCache.delete(tleCache.keys().next().value!);
 tleCache.set(key,parsed);return parsed;
}
export function stumpff(z:number):[number,number]{
 if(Math.abs(z)<.1){
  let c=.5,s=1/6,tc=c,ts=s;
  for(let n=1;n<12;n++){tc*=-z/((2*n+1)*(2*n+2));ts*=-z/((2*n+2)*(2*n+3));c+=tc;s+=ts}
  return [c,s];
 }
 if(z>0){const u=Math.sqrt(z);return [2*Math.sin(u/2)**2/z,(u-Math.sin(u))/(u*u*u)]}
 const u=Math.sqrt(-z);
 return [(Math.cosh(u)-1)/(u*u),(Math.sinh(u)-u)/(u*u*u)];
}
/** Universal anomaly from perihelion, continuous through e=1. AU and TDB days. */
export function heliocentricEcliptic(o:MinorOrbit,jd:number):[number,number,number]|null{
 const alpha=(1-o.e)/o.q;
 let dt=jd-o.tpJD;
 if(alpha>0){
  const period=2*Math.PI/(GAUSSIAN_K*alpha**1.5);
  if(Math.abs(dt)>period/2){dt%=period;if(dt>period/2)dt-=period;else if(dt< -period/2)dt+=period}
 }
 if(!Number.isFinite(dt))return null;
 const direction=Math.sign(dt),rhs=GAUSSIAN_K*Math.abs(dt);
 let chi=0;
 if(rhs>0){
  const fn=(x:number)=>o.q*x+o.e*x*x*x*stumpff(alpha*x*x)[1]-rhs;
  let hi=Math.max(1e-8,Math.min(1,rhs/o.q)),lo=0;
  for(let n=0;n<64&&fn(hi)<0;n++)hi*=2;
  if(fn(hi)<0||!Number.isFinite(hi))return null;
  for(let n=0;n<80;n++){const mid=(lo+hi)/2;if(fn(mid)>0)hi=mid;else lo=mid}
  chi=direction*(lo+hi)/2;
 }
 const [c,s]=stumpff(alpha*chi*chi);
 const x=o.q-chi*chi*c;
 const y=(dt-chi**3*s/GAUSSIAN_K)*Math.sqrt(MU*(1+o.e)/o.q);
 const O=o.node*RAD,w=o.arg*RAD,i=o.i*RAD;
 const u=x*Math.cos(w)-y*Math.sin(w),v=x*Math.sin(w)+y*Math.cos(w);
 const p:[number,number,number]=[u*Math.cos(O)-v*Math.cos(i)*Math.sin(O),u*Math.sin(O)+v*Math.cos(i)*Math.cos(O),v*Math.sin(i)];
 return p.every(Number.isFinite)?p:null;
}
export function minorValidityDays(kind:"asteroid"|"comet"){return kind==="asteroid"?30:7}
export function motionAvailable(target:MovingTarget,date:Date){
 if(!Number.isFinite(date.getTime()))return false;
 if(target.kind==="satellite"){try{return Math.abs(date.getTime()-getTle(target.tle).epoch)<=DAY}catch{return false}}
 return Math.abs(new AstroTime(date).tt+J2000-target.orbit.epochJD)<=minorValidityDays(target.kind);
}
function minorPosition(target:MinorTarget,date:Date,loc:SkyPosition){
 if(!motionAvailable(target,date))return null;
 const time=new AstroTime(date),jd=time.tt+J2000,obs=new Observer(loc.lat,loc.lon,0),site=ObserverVector(time,obs,false),earth=HelioVector(Body.Earth,time);
 const epsilon=84381.448/3600*RAD;
 let delay=0,vector:Vector|undefined;
 for(let n=0;n<4;n++){
  const p=heliocentricEcliptic(target.orbit,jd-delay);if(!p)return null;
  vector=new Vector(p[0]-earth.x-site.x,p[1]*Math.cos(epsilon)-p[2]*Math.sin(epsilon)-earth.y-site.y,p[1]*Math.sin(epsilon)+p[2]*Math.cos(epsilon)-earth.z-site.z,time);
  const distance=Math.hypot(vector.x,vector.y,vector.z);
  // Close encounters require a perturbed numerical ephemeris.
  if(!Number.isFinite(distance)||distance<.1)return null;
  delay=distance/173.144632674240;
 }
 if(!vector)return null;
 const eq=EquatorFromVector(RotateVector(Rotation_EQJ_EQD(time),vector));
 const h=Horizon(time,obs,eq.ra,eq.dec);
 if(!Number.isFinite(h.altitude+h.azimuth))return null;
 return {alt:h.altitude,az:h.azimuth,ra:eq.ra,dec:eq.dec,distanceAu:eq.dist};
}
function satPosition(target:SatTarget,date:Date,loc:SkyPosition){
 if(!motionAvailable(target,date))return null;
 const {sat}=getTle(target.tle),state=propagate(sat,date);if(!state?.position)return null;
 const h=ecfToLookAngles({latitude:loc.lat*RAD,longitude:loc.lon*RAD,height:0},eciToEcf(state.position,gstime(date)));
 if(!Number.isFinite(h.azimuth+h.elevation+h.rangeSat)||h.rangeSat<=0)return null;
 return {alt:h.elevation/RAD,az:(h.azimuth/RAD+360)%360,rangeKm:h.rangeSat};
}
export function movingTargetPosition(target:MovingTarget,date:Date,loc:SkyPosition){
 try{return target.kind==="satellite"?satPosition(target,date,loc):minorPosition(target,date,loc)}catch{return null}
}
export function movingTargetObjects(targets:MovingTarget[],date:Date,loc:SkyPosition):SkyObject[]{
 const result:SkyObject[]=[];
 for(const target of targets){
  const pos=movingTargetPosition(target,date,loc);if(!pos)continue;
  const detail=target.kind==="satellite"?"SGP4 / TLE. Dane ważne w zakresie ±24 h od epoki.":"Przybliżony model dwuciałowy, bez perturbacji planetarnych. Zakres ±"+minorValidityDays(target.kind)+" dni od epoki. Nie używać do precyzyjnego celowania.";
  const detailEn=target.kind==="satellite"?"SGP4 / TLE. Elements valid within ±24 hours of their epoch.":"Approximate two-body model without planetary perturbations. Valid within ±"+minorValidityDays(target.kind)+" days of epoch. Not for precision pointing.";
  const distance="rangeKm" in pos?Math.round(pos.rangeKm)+" km":pos.distanceAu.toFixed(4)+" au";
  result.push({id:target.id,name:target.name,kind:"solar",equipment:"telescope",alt:pos.alt,az:pos.az,mag:target.magnitude,source:"user",note:[target.note,detail,"Odległość "+distance].filter(Boolean).join(" "),noteEn:[target.note,detailEn,"Distance "+distance].filter(Boolean).join(" ")});
 }
 return result;
}
