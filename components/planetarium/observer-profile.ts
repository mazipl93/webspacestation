import {isObservationCity, type ObservationCity} from "@/lib/ops/observation-weather";
import {parseDeepSkyCatalogue} from "@/lib/planetarium/engine/deep-sky-index";
import {clampBrightness,clampBortle} from "@/lib/planetarium/sky-appearance";
import type {StarRow} from "@/lib/planetarium/star-catalogue";
import type {NgcEntry} from "@/lib/planetarium/survey";

export type Target = {id:string; name:string; star?:StarRow; ngc?:NgcEntry};
type Profile = {
  city?:ObservationCity;
  brightness:number;
  bortle:number;
  terrain:"natural"|"flat";
  ground:boolean;
  atmosphere:boolean;
  figures:boolean;
  starNames:boolean;
  grid:boolean;
  milkyWay:boolean;
  opticalDetail:boolean;
  favorites:Target[];
  recent:Target[];
};

const profileKey = "wss.observatory.profile.v1";
function targets(input:unknown):Target[] {
  if (!Array.isArray(input)) return [];
  return input.filter(item => {
    if (!item || typeof item.name !== "string" || typeof item.id !== "string") return false;
    if (item.ngc) {
      try { parseDeepSkyCatalogue([item.ngc]); } catch { return false; }
    }
    const row = item.star;
    return !row || (Array.isArray(row) && row.length === 4 &&
      row.slice(0,3).every(Number.isFinite) && row[0]>=0 && row[0]<360 && Math.abs(row[1])<=90 &&
      (row[3]===null || Number.isFinite(row[3])));
  });
}

export function readProfile(enabled:boolean):Partial<Profile> {
  if (!enabled) return {};
  try {
    const data = JSON.parse(localStorage.getItem(profileKey) || "{}");
    const profile:Partial<Profile> = {
      favorites:targets(data.favorites),
      recent:targets(data.recent).slice(0,12)
    };
    if (typeof data.city==="string" && isObservationCity(data.city)) profile.city=data.city;
    if (Number.isFinite(data.brightness)) profile.brightness=clampBrightness(data.brightness);
    if (Number.isFinite(data.bortle)) profile.bortle=clampBortle(data.bortle);
    if (data.terrain==="natural" || data.terrain==="flat") profile.terrain=data.terrain;
    for (const key of ["ground","atmosphere","figures","starNames","grid","milkyWay","opticalDetail"] as const) {
      if (typeof data[key]==="boolean") profile[key]=data[key];
    }
    return profile;
  } catch { return {}; }
}

export function saveProfile(profile:Profile) {
  try {
    localStorage.setItem(profileKey, JSON.stringify(profile));
    return true;
  } catch { return false; }
}
