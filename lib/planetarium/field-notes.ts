import type {SkyObject} from "@/lib/astronomy/sky-types";
import {STAR_BY_ID} from "./named-stars";
import {MESSIER} from "./messier";
import type {StarMetadata} from "./catalogue-star";

// Editorial notes based on NASA Solar System Exploration and Hubble's Messier catalogue.
// https://science.nasa.gov/solar-system/planets/
// https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/
const notes:Record<string,string>={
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
export function fieldNote(o:SkyObject,meta?:StarMetadata){
 const key=o.messier?"m"+o.messier:o.id;
 if(notes[key])return notes[key];
 if(o.kind==="star"){
  const star=STAR_BY_ID.get(o.id),pc=star?.pc??meta?.distance,spec=star?.spectrum??meta?.spectrum;
  const place=star?.con||o.constellation;
  return ["Gwiazda"+(place?" w gwiazdozbiorze "+place:"")+(spec?" o typie widmowym "+spec:"")+".",
   pc&&pc>0&&pc<10000?"Światło tej gwiazdy dociera do nas po około "+Math.round(pc*3.26156).toLocaleString("pl-PL")+" latach.":"",
   o.note].filter(Boolean).join(" ");
 }
 const type=MESSIER.find(m=>m.n===o.messier)?.type;
 if(type&&kinds[type])return kinds[type]+(o.angularSize?" o rozmiarze kątowym "+o.angularSize.replace(/x/g," × ")+"′":"")+". "+(o.equipment==="telescope"?"Zacznij od małego powiększenia, a po odnalezieniu obiektu zwiększ je, żeby dostrzec drobne szczegóły.":"Do pierwszej obserwacji wybierz szerokie pole widzenia.");
 return o.note||"";
}
