import {catalogueDirection,type Vec3} from "./star-transform";
// IAU Galactic orientation (J2000/ICRS approximation).
// https://docs.astropy.org/en/stable/coordinates/galactocentric.html
export const GALACTIC_POLE={ra:192.85948,dec:27.12825};
export const GALACTIC_CENTER={ra:266.4051,dec:-28.936175};
export const DEFAULT_BRIGHTNESS=1.35;
export const clampBrightness=(v:number)=>Number.isFinite(v)?Math.max(.7,Math.min(2,v)):DEFAULT_BRIGHTNESS;
export function galacticDirections(basis:[Vec3,Vec3,Vec3]){return {pole:catalogueDirection(GALACTIC_POLE.ra,GALACTIC_POLE.dec,basis),center:catalogueDirection(GALACTIC_CENTER.ra,GALACTIC_CENTER.dec,basis)}}

// Approximate visual presets; not a measured site brightness or calibrated Bortle model.
export const DEFAULT_BORTLE=4;
export const clampBortle=(v:number)=>Number.isFinite(v)?Math.max(1,Math.min(9,Math.round(v))):DEFAULT_BORTLE;
export function pollutionStrength(bortle:number){return ((clampBortle(bortle)-1)/8)**1.65}
export function lunarGlow(altitude:number,phase:number){if(!Number.isFinite(altitude)||!Number.isFinite(phase))return 0;return Math.max(0,Math.sin(Math.min(90,altitude)*Math.PI/180))**.45*Math.max(0,Math.min(1,phase))**1.5*(altitude>0?1:0)}
export function environmentalMagnitude(base:number,pollution:number,moon:number,atmosphere:boolean){return atmosphere?base-3.1*Math.max(0,Math.min(1,pollution))-.9*Math.max(0,Math.min(1,moon)):base}
