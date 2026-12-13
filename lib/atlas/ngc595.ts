import type {AtlasDraft} from "./editorial";
import type {FixedSkyObject} from "../astronomy/sky-types";

const source="https://esahubble.org/images/heic1901c/";
const catalogue="https://github.com/mattiaverga/OpenNGC";
const name="NGC 595",slug="ngc595",category="mglawice";
const ra=23.3909583,dec=30.6915556,constellation="Trójkąt";
const note="W ramieniu Galaktyki Trójkąta (M33) młode gwiazdy rozświetlają obłok wodoru. Mgławica zajmuje niespełna dwie minuty łuku. Wybierz „Zbliż”, żeby zobaczyć szczegóły na mapie, lub „Zdjęcie”, żeby otworzyć kadr Hubble’a.";
export const ngc595:FixedSkyObject={slug,category,name,href:"/atlas/mglawice/ngc595",ra,dec,constellation,note,source,equipment:"telescope",angularSize:"1.73",aliases:"NGC 595 · NGC595 · obszar powstawania gwiazd mgławica w Galaktyce Trójkąta"};
const measurements=[["Rektascensja (J2000)",ra],["Deklinacja (J2000)",dec],["Rozmiar kątowy",1.73]] as const;
const draft:AtlasDraft={
 name,slug,category,level:"CATALOGUE",region:"gleboki-kosmos",catalogueKey:"ngc 595",aliases:["NGC595"],
 summary:"W Galaktyce Trójkąta, około trzech milionów lat świetlnych od nas, młode gwiazdy rozświetlają obłok wodoru.",
 body:"Światło młodych gwiazd\n\nGorące gwiazdy wysyłają promieniowanie ultrafioletowe, które odrywa elektrony od atomów wodoru. Kiedy elektrony ponownie łączą się z protonami, gaz emituje światło. Tak powstaje charakterystyczna poświata obszaru H II.\n\nGdzie patrzeć\n\nZacznij od Galaktyki Trójkąta, znanej jako M33. NGC 595 leży na północny zachód od jej jądra. Zdjęcie z teleskopu Hubble’a pokazuje tylko mały wycinek mozaiki tej galaktyki. Na szerokiej mapie nieba mgławicę łatwiej odnaleźć po znaczniku.\n\nPierwsza obserwacja\n\nHeinrich Louis d’Arrest odkrył tę mgławicę 1 października 1864 roku.",
 sources:[{label:"ESA/Hubble, NGC 595",url:source},{label:"OpenNGC, dane katalogowe",url:catalogue}],
 image:{url:"https://cdn.esahubble.org/archives/images/large/heic1901c.jpg",credit:"NASA, ESA, M. Durbin, J. Dalcanton i B. F. Williams (University of Washington)",license:"CC BY 4.0",sourceUrl:source},
 observation:{kind:"fixed",id:"NGC 595",ra,dec,constellation,source:"https://simbad.cds.unistra.fr/simbad/sim-id?Ident=NGC+595",survey:"optical",fov:.15},
 measurements:measurements.map(([parameter,value],i)=>({parameter,value,unit:i===2?"′":"°",uncertaintyHigh:null,uncertaintyLow:null,qualification:null,sourceUrl:catalogue}))
};
export const ngc595Card={category,draft,revision:{createdAt:"2026-12-13T00:00:00Z",measurements:draft.measurements.map((m,i)=>({...m,id:slug+i}))}};
