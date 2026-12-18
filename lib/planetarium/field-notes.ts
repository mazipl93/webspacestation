import type {SkyObject} from "@/lib/astronomy/sky-types";
import {STAR_BY_ID} from "./named-stars";
import {MESSIER} from "./messier";
import {messierEditorial} from "./editorial-messier";
import type {StarMetadata} from "./catalogue-star";
import {englishNotes,translatedBaselineNote,translatedCatalogueName,displayConstellation} from "./english-objects";

// Editorial notes based on NASA Solar System Exploration and Hubble's Messier catalogue.
// https://science.nasa.gov/solar-system/planets/
// https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/
const notes:Record<string,string>={
 "hip-71683":"Rigil Kentaurus to jaśniejsza gwiazda pary Alfa Centauri AB. Przypomina Słońce typem widmowym.",
 "hip-71681":"Toliman to chłodniejszy, pomarańczowy składnik pary Alfa Centauri AB. Obie gwiazdy obiegają wspólny środek masy.",
 "hyg-70666":"Najbliższa Słońcu gwiazda leży około 4,25 roku świetlnego od nas. Ten czerwony karzeł jest zbyt słaby, aby zobaczyć go gołym okiem.",
 io:"Wulkany Io czerpią energię z rozciągania i ściskania wnętrza księżyca przez siły pływowe Jowisza.",
 europa:"Pod popękaną skorupą lodu Europy prawdopodobnie kryje się słony ocean. Na powierzchni widać długie, przecinające się pasma.",
 ganimedes:"Największy księżyc Układu Słonecznego ma większą średnicę niż Merkury i wytwarza własne pole magnetyczne.",
 kallisto:"Na starej, pokrytej kraterami powierzchni Kallisto wyróżnia się wielopierścieniowy basen uderzeniowy Walhalla.",
 merkury:"Najmniejsza planeta Układu Słonecznego trzyma się blisko Słońca na naszym niebie. Najłatwiej wypatrzyć ją nisko nad odsłoniętym horyzontem po zachodzie lub przed wschodem Słońca.",
 wenus:"Warstwa chmur odbija dużą część światła słonecznego. W teleskopie widać fazy Wenus. Im cieńszy sierp, tym większa zwykle wydaje się jej tarcza.",
 mars:"Rdzawy odcień Marsa pochodzi od tlenków żelaza na powierzchni. W okolicach opozycji warto szukać jasnych czap polarnych.",
 jowisz:"Cztery największe księżyce Jowisza zmieniają układ nawet w ciągu jednego wieczoru. Porównaj ich położenie po kilku godzinach.",
 saturn:"Pierścienie Saturna tworzą niezliczone bryłki lodu i odłamki skalne. Ich widoczne nachylenie zmienia się w trakcie obiegu planety wokół Słońca.",
 uran:"Uran obraca się niemal na boku. Jego oś leży blisko płaszczyzny orbity, co prowadzi do wyjątkowo długich dni i nocy polarnych.",
 neptun:"Najdalsza planeta Układu Słonecznego. Na tle gwiazd przesuwa się powoli, dlatego łatwiej rozpoznać ją, porównując widok z kilku nocy.",
 ksiezyc:"Spójrz na granicę światła i cienia. Niskie położenie Słońca nad księżycowym krajobrazem wydłuża tam cienie gór i ścian kraterów.",
 slonce:"Nasza najbliższa gwiazda dostarcza Ziemi światła i ciepła. Do bezpośredniej obserwacji Słońca potrzebny jest odpowiedni filtr słoneczny.",
 m31:"Pod ciemnym niebem Galaktyka Andromedy przypomina wydłużoną plamkę. W lornetce najłatwiej dostrzec jej jasne centrum. Dysk rozciąga się daleko poza widoczną poświatę.",
 m42:"Wielka Mgławica w Orionie leży w mieczu Oriona. W jej jasnej części spróbuj rozdzielić gwiazdy Trapezu, które rozświetlają otaczający je gaz.",
 m45:"Plejady zajmują na niebie duży obszar. Małe powiększenie pozwala objąć spojrzeniem całą gromadę. Błękitne smugi na zdjęciach to światło rozproszone na pyle.",
 m57:"Mgławica Pierścień w Lutni jest gazową otoczką odrzuconą przez starzejącą się gwiazdę. W teleskopie poszukaj ciemniejszego środka.",
 m13:"W Wielkiej Gromadzie Herkulesa najpierw dostrzeżesz jasne, zwarte centrum. Pojedyncze gwiazdy najłatwiej rozdzielić na obrzeżach."
};
const kinds:Record<string,string>={s:"Galaktyka spiralna",e:"Galaktyka",i:"Galaktyka nieregularna",gc:"Gromada kulista",oc:"Gromada otwarta",pn:"Mgławica planetarna",sfr:"Obszar powstawania gwiazd",snr:"Pozostałość po supernowej",rn:"Mgławica refleksyjna"};
const legacyNgc595="W ramieniu Galaktyki Trójkąta (M33) młode gwiazdy rozświetlają obłok wodoru. Mgławica zajmuje niespełna dwie minuty łuku. Wybierz „Zbliż”, żeby zobaczyć szczegóły na mapie, lub „Zdjęcie”, żeby otworzyć kadr Hubble’a.";
const ngc595Editorial="W ramieniu Galaktyki Trójkąta (M33) młode gwiazdy rozświetlają obłok wodoru. Mgławica zajmuje niespełna dwie minuty łuku.";
function catalogueNote(o:SkyObject,language:"pl"|"en"){
 if(o.kind!=="deep"||!/^ngc[- ]?\d+$/i.test(o.id))return "";
 const [prefix,...parts]=o.name.split(" · ");
 if(!/^NGC\s+\d+$/i.test(prefix)||!parts.length)return "";
 const type=parts.join(" · ");
 const translated=translatedCatalogueName(o.name);
 if(translated===o.name)return "";
 const size=o.angularSize?.trim();
 const validSize=size&&/^\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)?$/.test(size);
 const dimension=validSize?(language==="pl"?" Rozmiar kątowy w katalogu: ":" Catalogue angular size: ")+size.replace(/x/g," × ")+"′.":"";
 return language==="pl"?type+"."+dimension+" Przy obserwacji zacznij od małego powiększenia.":translated.split(" · ").slice(1).join(" · ")+"."+dimension+" Start observing at low magnification.";
}
export function fieldNote(o:SkyObject,meta?:StarMetadata,language:"pl"|"en"="pl"){
 if(language==="en")return englishFieldNote(o,meta);
 if(/^user-[a-f0-9]{32}$/.test(o.id))return o.note||"Własny punkt obserwacji (ICRS/J2000).";
 const key=o.messier?"m"+o.messier:o.id;
 // Published editorial notes take precedence over a local fallback, including edits to an existing ID.
 const published=typeof o.href==="string"&&/^\/atlas\/[a-z0-9-]+\/[a-z0-9-]+$/.test(o.href)?o.note?.trim():"";
 if(published)return o.id==="ngc595"&&published===legacyNgc595?ngc595Editorial:published;
 if(o.note?.trim()&&o.id.startsWith("user-"))return o.note;
 const messier=MESSIER.find(m=>m.n===o.messier);
 if(messier)return messierEditorial(messier,"pl");
 if(notes[key])return notes[key]+(o.kind==="star"&&o.constellation&&!notes[key].includes(o.constellation)?" Gwiazdozbiór: "+o.constellation+".":"");
 if(o.id==="iss")return "Międzynarodowa Stacja Kosmiczna to załogowe laboratorium na orbicie Ziemi. Podczas oświetlonego przelotu może być widoczna jako jasny punkt.";
 if(o.id.startsWith("sat-"))return "Satelita na orbicie okołoziemskiej. Jego widoczność zależy od położenia, oświetlenia i warunków obserwacji.";
 if(o.kind==="star"){
  const star=STAR_BY_ID.get(o.id),pc=star?.pc??meta?.distance,spec=star?.spectrum??meta?.spectrum;
  const place=star?.con||o.constellation;
  return ["Gwiazda"+(place?" · "+place:"")+(spec?" o typie widmowym "+spec:"")+".",
   pc&&pc>0&&pc<10000?"Światło tej gwiazdy dociera do nas po około "+Math.round(pc*3.26156).toLocaleString("pl-PL")+" latach.":"",
   ].filter(Boolean).join(" ");
 }
 const type=MESSIER.find(m=>m.n===o.messier)?.type;
 if(type&&kinds[type])return kinds[type]+(o.angularSize?" o rozmiarze kątowym "+o.angularSize.replace(/x/g," × ")+"′":"")+". "+(o.equipment==="telescope"?"Zacznij od małego powiększenia, a po odnalezieniu obiektu zwiększ je, żeby dostrzec drobne szczegóły.":"Do pierwszej obserwacji wybierz szerokie pole widzenia.");
 return o.note&&!/^OpenNGC\s*·\s*pozycja J2000$/.test(o.note)?o.note:catalogueNote(o,"pl");
}

const englishKinds:Record<string,string>={s:"Spiral galaxy",e:"Galaxy",i:"Irregular galaxy",gc:"Globular cluster",oc:"Open cluster",pn:"Planetary nebula",sfr:"Star-forming region",snr:"Supernova remnant",rn:"Reflection nebula"};
function englishFieldNote(o:SkyObject,meta?:StarMetadata){
 if(/^user-[a-f0-9]{32}$/.test(o.id))return o.noteEn||o.note||"Custom observing target (ICRS/J2000).";
 const key=o.messier?"m"+o.messier:o.id;
 // Published Atlas descriptions remain available in their original language.
 // Do not pretend that unreviewed editorial translations have been published.
 const published=typeof o.href==="string"&&/^\/atlas\/[a-z0-9-]+\/[a-z0-9-]+$/.test(o.href)?o.note?.trim():"";
 if(o.noteEn?.trim())return o.noteEn.trim();
 if(published)return translatedBaselineNote(published)??[englishNotes[key],"Original Atlas description (Polish): "+published].filter(Boolean).join(" ");
 const messier=MESSIER.find(m=>m.n===o.messier);
 if(messier)return messierEditorial(messier,"en");
 if(englishNotes[key])return englishNotes[key];
 if(o.id.startsWith("sat-"))return "Earth-orbiting satellite. Visibility depends on position, illumination and observing conditions.";
 if(o.kind==="star"){
  const star=STAR_BY_ID.get(o.id),pc=star?.pc??meta?.distance,spec=star?.spectrum??meta?.spectrum;
  return ["Star"+((star?.con||o.constellation)?" · "+displayConstellation(star?.con||o.constellation||"","en"):"")+(spec?" of spectral type "+spec:"")+".",pc&&pc>0&&pc<10000?"Its light takes about "+Math.round(pc*3.26156).toLocaleString("en-US")+" years to reach us.":""].filter(Boolean).join(" ");
 }
 const type=MESSIER.find(m=>m.n===o.messier)?.type;
 if(type&&englishKinds[type])return englishKinds[type]+(o.angularSize?" with angular size "+o.angularSize.replace(/x/g," × ")+"′":"")+". "+(o.equipment==="telescope"?"Start at low magnification, then increase it to examine details.":"Use a wide field of view for your first observation.");
 return o.note&&!/^OpenNGC\s*·\s*pozycja J2000$/.test(o.note)?"Original catalogue description: "+o.note:catalogueNote(o,"en");
}
