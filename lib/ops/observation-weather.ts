export const OBSERVATION_CITIES={
 "Gdańsk":[54.35,18.65],"Warszawa":[52.23,21.01],"Kraków":[50.06,19.94],"Wrocław":[51.11,17.04],"Poznań":[52.41,16.93],"Białystok":[53.13,23.17],"Szczecin":[53.43,14.55]
} as const;
export type ObservationCity=keyof typeof OBSERVATION_CITIES;
export function isObservationCity(v:unknown):v is ObservationCity{return typeof v==="string"&&Object.hasOwn(OBSERVATION_CITIES,v)}
export type ObservationWeather={cloud:number|null;eveningCloud:number|null;sunrise:string;sunset:string;time:string|null;day:string;updatedAt:string;hours?:{time:string;cloud:number|null}[]};
function obj(v:unknown):Record<string,unknown>{return v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{}}
function pct(v:unknown):number|null{return typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=100?v:null}
function timestamp(v:unknown):string|null{return typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))?v:null}
export function parseObservationWeather(input:unknown,now:Date):ObservationWeather{
 const root=obj(input),current=obj(root.current),daily=obj(root.daily),hourly=obj(root.hourly);
 const sunrise=timestamp(Array.isArray(daily.sunrise)?daily.sunrise[0]:null),sunset=timestamp(Array.isArray(daily.sunset)?daily.sunset[0]:null);
 if(!sunrise||!sunset||sunrise.slice(0,10)!==sunset.slice(0,10))throw Error("Missing solar times");
 const day=sunset.slice(0,10),times=Array.isArray(hourly.time)?hourly.time:[],clouds=Array.isArray(hourly.cloud_cover)?hourly.cloud_cover:[];
 const eveningIndex=times.indexOf(day+"T21:00"),time=timestamp(current.time);
 const hours=times.slice(0,192).flatMap((t,i)=>{const stamp=timestamp(t);return stamp?[{time:stamp,cloud:pct(clouds[i])}]:[]});
 return {hours,cloud:time?pct(current.cloud_cover):null,eveningCloud:eveningIndex>=0?pct(clouds[eveningIndex]):null,sunrise:sunrise.slice(11,16),sunset:sunset.slice(11,16),time,day,updatedAt:now.toISOString()};
}
