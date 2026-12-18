import type {SkyCatalogue,SkyObject} from "@/lib/astronomy/sky-types";
export const SURVEY_CREDIT="Legacy Surveys / D. Lang (Perimeter Institute)";
export const SURVEY_POLICY="https://www.legacysurvey.org/acknowledgment/#usage-of-images-from-the-sky-viewer";
export const SURVEY_LICENSE="https://creativecommons.org/licenses/by/4.0/";
export type SurveyCard={id:string;name:string;ra:number;dec:number;mag:number;size:number;source:string;pixscale:number;width:number;height:number;bytes:number;sha256:string};
const finite=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x);
export function surveyImageKey(card:SurveyCard){return "survey/"+card.id+".jpg"}
export function parseSurveyCards(raw:unknown):SurveyCard[]{
 if(!raw||typeof raw!=="object")throw Error("Invalid survey manifest");
 const m=raw as Record<string,unknown>;
 if(m.schema!==1||m.layer!=="ls-dr10"||m.credit!==SURVEY_CREDIT||m.license!=="CC BY 4.0"||m.licenseUrl!==SURVEY_LICENSE||m.policy!==SURVEY_POLICY||!Array.isArray(m.images)||m.count!==m.images.length||m.images.length>300)throw Error("Invalid survey manifest");
 const ids=new Set<string>(),hashes=new Set<string>();
 return m.images.map((item:unknown)=>{
  if(!item||typeof item!=="object")throw Error("Invalid survey card");
  const c=item as SurveyCard;
  if(!/^ngc[1-9]\d{0,3}$/.test(c.id)||c.name!=="NGC "+c.id.slice(3)||ids.has(c.id)||hashes.has(c.sha256)||!finite(c.ra)||c.ra<0||c.ra>=360||!finite(c.dec)||Math.abs(c.dec)>90||!finite(c.mag)||!finite(c.size)||c.size<=0||!finite(c.pixscale)||c.pixscale<.262||c.pixscale>4||c.width!==384||c.height!==384||!Number.isSafeInteger(c.bytes)||c.bytes<=2000||c.bytes>500000||!/^[a-f0-9]{64}$/.test(c.sha256))throw Error("Invalid survey card");
  const url=new URL(c.source);
  if(url.origin!=="https://www.legacysurvey.org"||url.pathname!=="/viewer/jpeg-cutout"||url.hash||url.username||url.password||url.searchParams.size!==5||url.searchParams.get("layer")!=="ls-dr10"||url.searchParams.get("size")!=="384"||Number(url.searchParams.get("ra"))!==c.ra||Number(url.searchParams.get("dec"))!==c.dec||Number(url.searchParams.get("pixscale"))!==c.pixscale||!url.searchParams.has("ra")||!url.searchParams.has("dec")||!url.searchParams.has("pixscale"))throw Error("Invalid survey source");
  ids.add(c.id);hashes.add(c.sha256);return c;
 });
}
function ngcIds(...values:(string|undefined)[]):string[]{
 const ids=new Set<string>();
 for(const value of values){if(!value)continue;for(const m of value.matchAll(/(?:^|[^a-z0-9])ngc[-\s]*0*([1-9]\d{0,3})(?!\d)/gi))ids.add("ngc"+m[1])}
 return [...ids];
}
export function surveyCardForObject(object:Pick<SkyObject,"id"|"name"|"aliases">,cards:ReadonlyMap<string,SurveyCard>){
 for(const id of ngcIds(object.id,object.name,object.aliases)){const card=cards.get(id);if(card)return card}
}
export function withSurveyTargets(catalogue:SkyCatalogue,cards:readonly SurveyCard[]):SkyCatalogue{
 const known=new Set(catalogue.fixed.flatMap(o=>ngcIds(o.slug,o.name,o.aliases)));
 const additions=cards.filter(c=>!known.has(c.id)).map(c=>({slug:c.id,name:c.name,category:"deep",href:"",ra:c.ra,dec:c.dec,constellation:"",equipment:"telescope" as const,note:"Galaktyka z katalogu NGC. Jej rozmiar kątowy w OpenNGC wynosi około "+c.size+"′. Zdjęcie z przeglądu DR10 pokazuje szczegóły niewidoczne przy obserwacji gołym okiem.",noteEn:"A galaxy in the NGC catalogue. Its approximate angular size in OpenNGC is "+c.size+"′. The DR10 survey photograph reveals details not visible to the naked eye.",source:"https://github.com/mattiaverga/OpenNGC",aliases:c.name,angularSize:String(c.size),magnitude:c.mag}));
 return additions.length?{...catalogue,fixed:[...catalogue.fixed,...additions]}:catalogue;
}

// A newer calibrated plate can supersede an offline DR10 card. Keep the card
// available offline, but list the target only once while its plate is loaded.
export function distinctSurveyCards(cards:readonly SurveyCard[],fields:readonly {id:string}[]){
 const ids=new Set(fields.map(f=>f.id));
 return cards.filter(c=>!ids.has(c.id));
}
