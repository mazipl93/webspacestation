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
