const zone="Europe/Warsaw";
const dayFormat=new Intl.DateTimeFormat("sv-SE",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"});
const offsetFormat=new Intl.DateTimeFormat("en",{timeZone:zone,timeZoneName:"longOffset"});
const clock=new Intl.DateTimeFormat("pl-PL",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
export function dayInPoland(time:number|Date){return dayFormat.format(time)}
export function moveDay(day:string,delta:number){return new Date(Date.parse(day+"T00:00:00Z")+delta*86400000).toISOString().slice(0,10)}
export function midnight(day:string){
 const utc=Date.parse(day+"T00:00:00Z");
 const offset=offsetFormat.formatToParts(utc).find(x=>x.type==="timeZoneName")?.value;
 const m=offset?.match(/GMT([+-])(\d{2}):(\d{2})/);
 return utc-(m?(m[1]==="-"?-1:1)*(Number(m[2])*60+Number(m[3]))*60000:0);
}
export function localClock(time:number|Date){return clock.format(time)}
export function dayMinutes(day:string){return (midnight(moveDay(day,1))-midnight(day))/60000}
export function localHourKey(time:number|Date){return dayInPoland(time)+"T"+localClock(time).slice(0,2)+":00"}

const secondsClock=new Intl.DateTimeFormat("pl-PL",{timeZone:zone,hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
export function localClockSeconds(time:number|Date){return secondsClock.format(time)}
// Civil day may contain 23, 24 or 25 hours. A slider uses elapsed real seconds,
// while a typed local clock resolves the first occurrence of an ambiguous autumn time.
export function localDaySeconds(day:string){return dayMinutes(day)*60}
export function localTimeAt(day:string,value:string):number|null{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!/^\d{2}:\d{2}(?::\d{2})?$/.test(value))return null;
 const [h,m,s=0]=value.split(":").map(Number);
 if(h>23||m>59||s>59)return null;
 const start=midnight(day);if(!Number.isFinite(start)||dayInPoland(start)!==day)return null;
 for(let i=0;i<dayMinutes(day);i++){const t=start+i*60000+s*1000;if(localClock(t)===value.slice(0,5))return t}
 return null;
}
