import "server-only";
import {unstable_cache} from "next/cache";
import {OBSERVATION_CITIES,parseObservationWeather,type ObservationCity} from "./observation-weather";
export function getObservationWeather(city:ObservationCity){
 return unstable_cache(async()=>{
  const [lat,lon]=OBSERVATION_CITIES[city];
  const q=new URLSearchParams({latitude:String(lat),longitude:String(lon),current:"cloud_cover",hourly:"cloud_cover",daily:"sunrise,sunset",timezone:"Europe/Warsaw",forecast_days:"1"});
  const response=await fetch("https://api.open-meteo.com/v1/forecast?"+q,{next:{revalidate:600},signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error("Weather unavailable");
  return parseObservationWeather(await response.json(),new Date());
 },["observation-weather-v1",city],{revalidate:600})();
}
