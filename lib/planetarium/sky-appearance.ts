import {catalogueDirection,type Vec3} from "./star-transform";
// IAU Galactic orientation (J2000/ICRS approximation).
// https://docs.astropy.org/en/stable/coordinates/galactocentric.html
export const GALACTIC_POLE={ra:192.85948,dec:27.12825};
export const GALACTIC_CENTER={ra:266.4051,dec:-28.936175};
export const DEFAULT_BRIGHTNESS=1.35;
export const clampBrightness=(v:number)=>Number.isFinite(v)?Math.max(.7,Math.min(2,v)):DEFAULT_BRIGHTNESS;
export function galacticDirections(basis:[Vec3,Vec3,Vec3]){return {pole:catalogueDirection(GALACTIC_POLE.ra,GALACTIC_POLE.dec,basis),center:catalogueDirection(GALACTIC_CENTER.ra,GALACTIC_CENTER.dec,basis)}}
