/** Civil time of the selected observation site, independent of the device zone. */
const formats=new Map<string,Intl.DateTimeFormat>();
function format(zone:string){
 let f=formats.get(zone);
 if(!f){
  f=new Intl.DateTimeFormat("en-GB",{timeZone:zone,calendar:"iso8601",numberingSystem:"latn",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
  if(formats.size>=64)formats.delete(formats.keys().next().value!);
  formats.set(zone,f);
 }
 return f;
}
export function validObserverZone(zone:unknown):zone is string{
 if(typeof zone!=="string"||zone.length>100||!/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(zone))return false;
 try{format(zone);return true}catch{return false}
}
function parts(time:number|Date,zone:string){
 const p=Object.fromEntries(format(zone).formatToParts(time).map(x=>[x.type,x.value]));
 return {day:p.year.padStart(4,"0")+"-"+p.month+"-"+p.day,clock:p.hour+":"+p.minute+":"+p.second};
}
export function observerDay(time:number|Date,zone:string){return parts(time,zone).day}
export function observerClock(time:number|Date,zone:string){return parts(time,zone).clock}
export function shiftCivilDay(day:string,delta:number){
 const t=Date.parse(day+"T00:00:00Z");
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==day)throw Error("Invalid civil date");
 return new Date(t+delta*86400000).toISOString().slice(0,10);
}
/** Resolve an entered civil time to the earliest matching instant; gaps return null. */
export function observerInstant(day:string,clock:string,zone:string):number|null{
 if(!validObserverZone(zone)||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!/^\d{2}:\d{2}(?::\d{2})?$/.test(clock))return null;
 const full=clock.length===5?clock+":00":clock;
 if(+full.slice(0,2)>23||+full.slice(3,5)>59||+full.slice(6)>59)return null;
 const guess=Date.parse(day+"T"+full+"Z");
 if(!Number.isFinite(guess)||new Date(guess).toISOString().slice(0,19)!==day+"T"+full)return null;
 // Collect offsets on either side of the civil time (including non-hour and DST changes).
 const offsets=new Set<number>();
 for(let t=guess-36*3600000;t<=guess+36*3600000;t+=6*3600000){
  const p=parts(t,zone);offsets.add(Date.parse(p.day+"T"+p.clock+"Z")-t);
 }
 const matches=[...offsets].map(offset=>guess-offset).filter(t=>{const p=parts(t,zone);return p.day===day&&p.clock===full});
 return matches.length?Math.min(...matches):null;
}
/** Find the first real second of a civil day, including a midnight DST gap. */
export function observerDayStart(day:string,zone:string):number|null{
 if(!validObserverZone(zone))return null;
 let guess:number;try{guess=Date.parse(shiftCivilDay(day,0)+"T00:00:00Z")}catch{return null}
 const exact=observerInstant(day,"00:00:00",zone);if(exact!==null)return exact;
 let lo=guess-36*3600000,hi=guess+36*3600000;
 while(hi-lo>1000){
  const mid=Math.floor((lo+hi)/2000)*1000;
  if(observerDay(mid,zone)<day)lo=mid;else hi=mid;
 }
 return observerDay(hi,zone)===day?hi:null;
}
export function observerDayBounds(day:string,zone:string):{start:number;end:number}|null{
 const start=observerDayStart(day,zone);if(start===null)return null;
 // A jurisdiction may skip a civil date when changing its offset.
 for(let i=1;i<=3;i++){
  const end=observerDayStart(shiftCivilDay(day,i),zone);
  if(end!==null&&end>start)return {start,end};
 }
 return null;
}
export function observationNightBounds(day:string,zone:string):{start:number;end:number}|null{
 const start=observerInstant(day,"12:00",zone),end=observerInstant(shiftCivilDay(day,1),"12:00",zone);
 return start!==null&&end!==null&&end>start?{start,end}:null;
}
