import test from "node:test";
import assert from "node:assert/strict";
import {AstroTime} from "astronomy-engine";
import {asteroidElements,heliocentricEcliptic,motionAvailable,movingTargetPosition,movingTargetObjects,validateMinorOrbit,validateTleOrbit} from "./user-motion";
import {serializeUserTargets,parseUserTargetFile,withUserTargets,mergeUserTargets,validateUserTarget} from "./user-targets";
import {EMPTY_CATALOGUE} from "../astronomy/sky-engine";
const K=.01720209895;
const date=new Date("2026-12-14T20:00:00Z");
const jd=new AstroTime(date).tt+2451545;
const loc={lat:54.35,lon:18.65};
const norm=(a:number[])=>Math.hypot(...a);
const approx=(a:number,b:number,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,a+" != "+b);
const base={epochJD:jd,q:1.6,e:0,i:0,node:0,arg:0,tpJD:jd};
test("circular orbit: quarter period, full period and reversible propagation",()=>{
 const quarter=Math.PI/(2*K/base.q**1.5);
 const p=heliocentricEcliptic(base,jd)!;approx(p[0],1.6);approx(p[1],0);
 const q=heliocentricEcliptic(base,jd+quarter)!;approx(q[0],0);approx(q[1],1.6);
 const backwards=heliocentricEcliptic(base,jd-quarter)!;approx(backwards[0],0);approx(backwards[1],-1.6);
 approx(norm(heliocentricEcliptic(base,jd+4*quarter)!),1.6);
});
test("elliptic, parabolic and hyperbolic solutions remain continuous around eccentricity one",()=>{
 const x=heliocentricEcliptic({...base,e:1},jd+30)!;
 const a=heliocentricEcliptic({...base,e:.99999999},jd+30)!;
 const b=heliocentricEcliptic({...base,e:1.00000001},jd+30)!;
 for(let k=0;k<3;k++){approx(a[k],x[k],1e-6);approx(b[k],x[k],1e-6)}
 assert.ok(norm(heliocentricEcliptic({...base,e:1.5},jd+30)!)>base.q);
 const apo=heliocentricEcliptic({...base,e:.5},jd+Math.PI/(K/(base.q/.5)**1.5))!;
 approx(norm(apo),base.q*1.5/.5,1e-7);
});
test("rotation and standard asteroid a/M conversion",()=>{
 const o=asteroidElements(jd,2,.2,90,90,0,180);
 approx(o.q,1.6);
 const p=heliocentricEcliptic(o,jd)!;
 approx(norm(p),2.4,1e-7);approx(p[0],0,1e-7);approx(p[1],-2.4,1e-7);
 assert.throws(()=>asteroidElements(jd,2,1.2,0,0,0,0));
 assert.throws(()=>validateMinorOrbit({...base,q:0},"comet"));
});
test("minor target position responds to time and site, and is omitted outside validity",()=>{
 const target={id:"user-"+"b".repeat(32),name:"Test comet",kind:"comet" as const,note:"",orbit:{...base,q:2.5,e:.7,i:15,node:65,arg:130}};
 const p=movingTargetPosition(target,date,loc)!;
 assert.ok(p&&Number.isFinite(p.alt+p.az)&&Math.abs(p.alt)<=90);
 const south=movingTargetPosition(target,date,{lat:-33.86,lon:151.21})!;
 assert.ok(Math.abs(p.alt-south.alt)>1);
 const later=new Date(date.getTime()+8*86400000);
 assert.equal(motionAvailable(target,later),false);assert.equal(movingTargetPosition(target,later,loc),null);
 assert.equal(movingTargetObjects([target],later,loc).length,0);
 assert.equal(withUserTargets(EMPTY_CATALOGUE,[target]).fixed.length,0);
 assert.deepEqual(parseUserTargetFile(serializeUserTargets([target])),[target]);
 assert.deepEqual(mergeUserTargets([target],[target]),[target]);
});
// Vallado SGP4 verification case 00005, epoch in 2000, as an offline fixture.
// Compute only checksum digit to make the fixture explicit and guard corruption.
function checked(line:string){
 const first=line.slice(0,68);
 assert.equal(first.length,68);
 return first+String(Array.from(first).reduce((n,c)=>n+(c==="-"?1:/^\d$/.test(c)?Number(c):0),0)%10);
}
const tle={line1:checked("1 00005U 58002B   00179.78495062  .00000023  00000-0  28098-4 0  4753"),line2:checked("2 00005  34.2682 348.7242 1859667 331.7664  19.3264 10.82419157413667")};
test("TLE checksum, epoch limits and geocentric propagation",()=>{
 assert.deepEqual(validateTleOrbit(tle),tle);
 assert.throws(()=>validateTleOrbit({...tle,line1:tle.line1.slice(0,68)+((Number(tle.line1[68])+1)%10)}));
 const t={id:"user-"+"c".repeat(32),name:"Satellite",note:"",kind:"satellite" as const,tle};
 const epoch=new Date(Date.UTC(2000,0,1)+(179.78495062-1)*86400000);
 assert.ok(motionAvailable(t,epoch));
 const p=movingTargetPosition(t,epoch,loc)!;
 assert.ok(p&&"rangeKm" in p&&p.rangeKm>0&&p.rangeKm<20000);
 assert.equal(movingTargetPosition(t,new Date(epoch.getTime()+25*3600000),loc),null);
 assert.deepEqual(validateUserTarget(t),t);
 assert.deepEqual(parseUserTargetFile(serializeUserTargets([t])),[t]);
});
