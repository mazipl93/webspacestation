import {MESSIER} from "./messier";
import {direction,RAD,wrap} from "./geometry";
import type {Vec3} from "./star-transform";

export type SurveyTarget={name:string;ra:number;dec:number;fov:number;href?:string};
export type SurveyId="2mass"|"wise"|"optical";
export const SURVEYS={
 optical:{name:"Pan-STARRS1 DR1 · optyczny i/r/g",url:"https://alasky.cds.unistra.fr/Pan-STARRS/DR1/color-i-r-g",resolution:"Zależna od poziomu HiPS i pokrycia",credit:"PS1 Surveys / University of Hawaiʻi / MAST-STScI; HiPS: CDS"},
 "2mass":{name:"2MASS · bliska podczerwień",url:"https://irsa.ipac.caltech.edu/data/hips/CDS/2MASS/Color",resolution:"0,805″/piksel (skala najwyższego poziomu)",credit:"2MASS / UMass / IPAC-Caltech / NASA / NSF; HiPS: CDS"},
 wise:{name:"AllWISE · podczerwień",url:"https://skies.esac.esa.int/AllWISEColor",resolution:"1,61″/piksel (skala najwyższego poziomu)",credit:"WISE / UCLA / JPL-Caltech / NASA; HiPS: CDS, mirror ESA"}
} as const;
export function objectFov(dim?:string){const a=Math.max(0,...(dim?.match(/\d+(?:\.\d+)?/g)??[]).map(Number));return a?Math.max(.025,Math.min(12,a/60*2.4)):.35}
export function cameraSurveyTarget(az:number,alt:number,fov:number,basis:[Vec3,Vec3,Vec3]):SurveyTarget{
 const d=direction(alt,az),eq=basis.map(b=>b.reduce((s,n,i)=>s+n*d[i],0));
 return {name:"Bieżący obszar nieba",ra:wrap(Math.atan2(eq[1],eq[0])/RAD),dec:Math.asin(Math.max(-1,Math.min(1,eq[2])))/RAD,fov:Math.max(.005,Math.min(100,fov))};
}
export const MESSIER_TARGETS:readonly SurveyTarget[]=MESSIER.map(m=>({name:"M"+m.n+" · "+m.name+" · "+m.aliases,ra:m.ra,dec:m.dec,fov:objectFov(m.dim)}));
export function surveyFrameUrl(target:SurveyTarget,survey:SurveyId){
 const p=new URLSearchParams({ra:String(wrap(target.ra)),dec:String(Math.max(-90,Math.min(90,target.dec))),fov:String(Math.max(.005,Math.min(100,target.fov))),survey});
 return "/planetarium/survey-frame.html?"+p.toString();
}
export type NgcEntry={id:string;name:string;ra:number;dec:number;size:number|null;type:string;mag?:number|null};
export function searchNgc(rows:NgcEntry[],q:string):NgcEntry[]{
 const n=q.toUpperCase().replace(/\s/g,"").replace(/^(NGC|IC)0+(?=\d)/,"$1");if(n.length<3)return [];
 const exact=rows.filter(r=>r.id.replace(/\s/g,"").toUpperCase()===n);
 return exact.length?exact.slice(0,20):rows.filter(r=>r.id.replace(/\s/g,"").toUpperCase().startsWith(n)||r.name.toUpperCase().includes(q.toUpperCase())).slice(0,20);
}

/** Keep simulation mode independent of archived IR. Optical zoom is optional and night-only. */
export function activeSurvey(ir:boolean,optical:boolean,fov:number,sunAlt:number,atmosphere:boolean,dec:number):SurveyId|null{
 if(ir)return "2mass";
 return optical&&fov<=8&&(!atmosphere||sunAlt<=-12)&&dec>=-29?"optical":null;
}
