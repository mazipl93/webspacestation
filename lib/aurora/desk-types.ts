export type Reading={value:number;time:string};
export type AuroraDeskData={kp:Reading|null;bz:Reading|null;speed:Reading|null;density:Reading|null;bt:Reading|null;forecast:Reading[];history:Reading[];updatedAt:string};
export function utcTime(value:unknown):string|null{
 if(typeof value!=="string")return null;
 const s=value.trim().replace(" ","T");
 const normalized=/Z$|[+-]\d\d:\d\d$/.test(s)?s:s+"Z";
 const n=Date.parse(normalized);return Number.isFinite(n)?new Date(n).toISOString():null;
}
export function reading(value:unknown,time:unknown,min:number,max:number):Reading|null{
 const t=utcTime(time);return typeof value==="number"&&Number.isFinite(value)&&value>=min&&value<=max&&t?{value,time:t}:null;
}
