export type Equipment="eye"|"binoculars"|"telescope";
export type ObservingProfile={equipment:Equipment|"off";source:string;note?:string;noteEn?:string};
export const EQUIPMENT_LABELS:Record<Equipment,string>={eye:"Gołym okiem",binoculars:"Lornetką",telescope:"Teleskopem"};
export const EQUIPMENT_ORDER:Record<Equipment,number>={eye:0,binoculars:1,telescope:2};
export function parseObservingProfile(value:unknown):ObservingProfile|undefined{
 if(value===undefined)return undefined;
 if(!value||typeof value!=="object"||Array.isArray(value))throw Error("Niepoprawny profil obserwacji.");
 const v=value as Record<string,unknown>,equipment=v.equipment;
 if(equipment!=="eye"&&equipment!=="binoculars"&&equipment!=="telescope"&&equipment!=="off")throw Error("Wybierz sprzęt obserwacyjny.");
 const source=typeof v.source==="string"?v.source.trim():"";
 if(equipment!=="off"){const u=new URL(source);if(u.protocol!=="https:"||u.username||u.password||source.length>2000)throw Error("Profil obserwacyjny wymaga źródła HTTPS.")}
 const note=typeof v.note==="string"?v.note.trim():"";if(note.length>400)throw Error("Uwaga obserwacyjna: maksymalnie 400 znaków.");
 const noteEn=typeof v.noteEn==="string"?v.noteEn.trim():"";if(v.noteEn!==undefined&&typeof v.noteEn!=="string")throw Error("Opis EN: oczekiwano tekstu.");if(noteEn.length>400)throw Error("Opis EN: maksymalnie 400 znaków.");
 return {equipment,source:equipment==="off"?"":source,...(note?{note}:{}),...(noteEn?{noteEn}:{})};
}
// Conservative initial editorial selection; not a limiting-magnitude calculation.
const MESSIER="https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/";
const BAA="https://britastro.org/section_information_/observing-challenges/the-messier-challenge";
export const INITIAL_PROFILES:Readonly<Record<string,ObservingProfile>>={
 m31:{equipment:"binoculars",source:MESSIER,note:"Pod bardzo ciemnym niebem także gołym okiem; rozległa, słaba poświata."},
 m42:{equipment:"eye",source:MESSIER,note:"Najjaśniejsza część mgławicy pod ciemnym niebem; lornetka pokaże więcej."},
 m45:{equipment:"eye",source:BAA,note:"Jasna gromada otwarta, szerokie pole widzenia."},
 m13:{equipment:"binoculars",source:BAA,note:"Lornetka: mała poświata; rozdzielenie gwiazd wymaga teleskopu."},
 m3:{equipment:"binoculars",source:BAA,note:"W lornetce słaba, nierozdzielona gromada."},
 m57:{equipment:"telescope",source:BAA,note:"Mała mgławica planetarna; potrzebne powiększenie."},
 m27:{equipment:"telescope",source:BAA,note:"Rozmyta mgławica; ciemne niebo pomaga."},
 m81:{equipment:"telescope",source:BAA,note:"Galaktyka o słabej powierzchniowej jasności."},
 m82:{equipment:"telescope",source:BAA,note:"Galaktyka, wymaga ciemnego nieba."},
 betelgeza:{equipment:"eye",source:"https://simbad.cds.unistra.fr/simbad/sim-id?Ident=Betelgeuse",note:"Jasna gwiazda zmienna, charakterystyczny czerwonawy kolor."}
};
