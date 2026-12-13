import {type Avm,checkAvm,avmTarget} from "@/lib/planetarium/avm";
import {parseObservingProfile,type ObservingProfile} from "@/lib/astronomy/observing-profile";
export type AtlasSurvey = "optical" | "infrared";
export type AtlasObservationConfig =
 | { kind: "off" }
 | { kind: "fixed"; plate?:Avm; id: string; ra: number; dec: number; fov: number; constellation: string; source: string; survey: AtlasSurvey; observing?:ObservingProfile }
 | { kind: "moving"; command: string; fov: number; survey: AtlasSurvey }
 | { kind: "iss" };
export type HeroCrop = { desktopX: number; desktopY: number; mobileX: number; mobileY: number; zoom: number };
function object(value: unknown): Record<string, unknown> {
 if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("Niepoprawna konfiguracja.");
 return value as Record<string, unknown>;
}
function numeric(v: unknown, min: number, max: number, label: string): number {
 if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) throw Error(label + ": niepoprawny zakres.");
 return v;
}
function text(v: unknown, max: number, label: string, required = true): string {
 if (typeof v !== "string" || v.trim().length > max || (required && !v.trim())) throw Error(label + ": niepoprawna wartość.");
 return v.trim();
}
export function parseObservation(value: unknown): AtlasObservationConfig | undefined {
 if (value === undefined) return undefined;
 const d = object(value);
 if (d.kind === "off" || d.kind === "iss") return {kind: d.kind};
 if (d.kind !== "fixed" && d.kind !== "moving") throw Error("Niepoprawny typ mapy.");
 const fov = numeric(d.fov, .1, 15, "Pole widzenia");
 const survey = d.survey ?? "optical";
 if (survey !== "optical" && survey !== "infrared") throw Error("Niepoprawny przegląd nieba.");
 if (d.kind === "moving") {
  const command = text(d.command, 24, "Identyfikator JPL");
  if (!/^\d{1,15};?$/.test(command) || command === "399") throw Error("Podaj poprawny identyfikator JPL (numer NAIF lub numer małego ciała ze średnikiem).");
  return {kind: "moving", command, fov, survey};
 }
 const id = text(d.id,160,"Identyfikator katalogowy");
 const ra = numeric(d.ra,0,359.999999999,"Rektascensja"), dec = numeric(d.dec,-90,90,"Deklinacja");
 const constellation = text(d.constellation ?? "",80,"Gwiazdozbiór",false);
 const url = new URL(text(d.source,2000,"Źródło współrzędnych"));
 if (url.protocol !== "https:" || url.username || url.password) throw Error("Źródło wymaga HTTPS.");
 const observing=parseObservingProfile(d.observing);
 const plate=d.plate===undefined?undefined:checkAvm(d.plate);
 if(plate)avmTarget(plate,ra,dec);
 return {kind:"fixed",...(plate?{plate}:{}),id,ra,dec,fov,constellation,source:url.href,survey,...(observing!==undefined?{observing}:{})};
}
export function parseHeroCrop(value:unknown):HeroCrop|undefined {
 if(value===undefined)return undefined;
 const d=object(value);
 return {desktopX:numeric(d.desktopX,0,100,"Kadr X PC"),desktopY:numeric(d.desktopY,0,100,"Kadr Y PC"),mobileX:numeric(d.mobileX,0,100,"Kadr X mobile"),mobileY:numeric(d.mobileY,0,100,"Kadr Y mobile"),zoom:numeric(d.zoom,1,3,"Powiększenie")};
}
