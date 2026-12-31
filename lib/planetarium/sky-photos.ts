import type {SkyCatalogue,SkyObject} from "@/lib/astronomy/sky-types";
import type {OpticalField} from "./optical-geometry";
import {moonImages} from "./moon-images";

type Photo={name:string;url:string;source:string;credit:string;note?:string};
function nasa(id:string,name:string,asset:string,credit:string,note:string):Photo {
 return {name,url:"/sky-photos/"+id+".webp",source:"https://images.nasa.gov/details/"+asset,credit,note};
}
const moons:Record<string,string>={io:"Io",europa:"Europa",ganimedes:"Ganimedes",kallisto:"Kallisto",fobos:"Fobos",dejmos:"Dejmos",mimas:"Mimas",enceladus:"Enceladus",tetyda:"Tetyda",dione:"Dione",rea:"Rea",tytan:"Tytan",japet:"Japet",ariel:"Ariel",umbriel:"Umbriel",tytania:"Tytania",oberon:"Oberon",miranda:"Miranda",tryton:"Tryton",charon:"Charon"};
export const photos:Record<string,Photo>={
 slonce:nasa("slonce","Słońce","PIA03149","ESA/NASA/SOHO","Protuberancja na brzegu Słońca w skrajnym ultrafiolecie."),
 merkury:nasa("merkury","Merkury","PIA15162","NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington","Mozaika powierzchni Merkurego z misji MESSENGER."),
 wenus:nasa("wenus","Wenus","PIA23791","NASA/JPL-Caltech","Dwa opracowania obrazu chmur Wenus z sondy Mariner 10."),
 ziemia:nasa("ziemia","Ziemia","as17-148-22727","NASA/Apollo 17","Ziemia z pokładu Apollo 17."),
 ksiezyc:nasa("ksiezyc","Księżyc","PIA00302","NASA/JPL/USGS","Widoczna z Ziemi strona Księżyca na mozaice zdjęć sondy Clementine."),
 mars:nasa("mars","Mars","PIA04591","NASA/JPL/Malin Space Science Systems","Mars w 2003 roku."),
 jowisz:nasa("jowisz","Jowisz","PIA02873","NASA/JPL/University of Arizona","Mozaika czterech zdjęć z sondy Cassini."),
 saturn:nasa("saturn","Saturn","PIA05380","NASA/JPL/Space Science Institute","Saturn i jego pierścienie z sondy Cassini."),
 uran:nasa("uran","Uran","PIA18182","NASA/JPL-Caltech","Uran podczas przelotu sondy Voyager 2 w 1986 roku."),
 neptun:nasa("neptun","Neptun","PIA01492","NASA/JPL","Neptun na zdjęciach sondy Voyager 2."),
 pluton:nasa("pluton","Pluton","PIA19708","NASA/Johns Hopkins University Applied Physics Laboratory/Southwest Research Institute","Pluton z sondy New Horizons w lipcu 2015 roku."),
 ...Object.fromEntries(Object.entries(moonImages).map(([id,p])=>[id,{...p,name:moons[id]}])),
 iss:nasa("iss","ISS","iss056e201174","NASA","Międzynarodowa Stacja Kosmiczna na tle Ziemi."),
 sgr:{name:"Sagittarius A*",url:"/sky-photos/sgr.webp",source:"https://www.eso.org/public/poland/images/eso2208-eht-mwa/",credit:"EHT Collaboration · CC BY 4.0",note:"Uśredniony obraz radiowy z obserwacji w 2017 roku. Jasny pierścień tworzy promieniowanie gorącego gazu wokół cienia czarnej dziury."}
};
export const photoIds=Object.keys(photos);
// SIMBAD Sgr A*, ICRS J2000, degrees. Keep the CMS catalogue immutable.
export function withGalacticCentre(c:SkyCatalogue):SkyCatalogue{
 const match=c.fixed.findIndex(o=>o.slug==="sgr"||/^(sagittarius|sgr)\s*a\*$/i.test(o.name));
 const existing=c.fixed[match];
 const centre={...existing,slug:"sgr",name:"Sagittarius A*",aliases:"Sgr A* · SgrA* · Sagittarius A · Centrum Drogi Mlecznej · Centrum Galaktyki · Czarna dziura",category:"czarne-dziury",constellation:"Strzelec",equipment:"telescope" as const,href:existing?.href??"",ra:266.416816625,dec:-29.0078249722,note:"Supermasywna czarna dziura w centrum Drogi Mlecznej. Znacznik wskazuje jej położenie. Obraz uzyskano dzięki sieci radioteleskopów EHT.",source:"https://simbad.cfa.harvard.edu/simbad/sim-id?Ident=Sgr+A%2A"};
 return {...c,fixed:[...c.fixed.filter((_,i)=>i!==match),centre]};
}


function targetLabel(id:string){
 if(id==="iss")return "SATELITA";
 if(id==="sgr")return "SGR A*";
 if(id==="slonce")return "GWIAZDA";
 if(id==="pluton")return "PLANETA KARŁOWATA";
 return id==="ksiezyc"||Object.hasOwn(moonImages,id)?"KSIĘŻYC":"PLANETA";
}

export function discoveryFrames(objects:readonly SkyObject[],fields:readonly OpticalField[]){
 const index=new Map(objects.map(o=>[o.id,o]));
 for(const o of objects)if(o.messier)index.set("m"+o.messier,o);
 const seen=new Set<string>();
 const frames=fields.flatMap(field=>{
  const obj=index.get(field.id);
  if(!obj||seen.has(obj.id))return [];
  seen.add(obj.id);
  return [{obj,title:field.name.replace(/^M[0-9]+ · /,""),label:field.id.toUpperCase(),fieldId:field.id}];
 });
 // Use only objects with an actual position at the selected instant.
 const targets=photoIds.flatMap(id=>{
  const obj=index.get(id);
  if(!obj||seen.has(id)||id==="ziemia")return [];
  return [{obj,title:obj.name,label:targetLabel(id),fieldId:""}];
 });
 // Preserve the featured field and interleave the rest before applying the horizon filter.
 const stride=Math.min(5,Math.max(1,Math.floor(frames.length/Math.max(1,targets.length))));
 const result=[];
 let i=0;
 for(const [position,frame] of frames.entries()){
  result.push(frame);
  if(i<targets.length&&position%stride===0)result.push(targets[i++]);
 }
 return result.concat(targets.slice(i));
}
