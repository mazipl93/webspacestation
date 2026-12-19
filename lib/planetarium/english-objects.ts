import {CONSTELLATIONS} from "./constellations";
import type {SkyObject} from "@/lib/astronomy/sky-types";
const solar:Record<string,string>={pluton:"Pluto",slonce:"Sun",ksiezyc:"Moon",merkury:"Mercury",wenus:"Venus",mars:"Mars",jowisz:"Jupiter",saturn:"Saturn",uran:"Uranus",neptun:"Neptune",ganimedes:"Ganymede",kallisto:"Callisto",io:"Io",europa:"Europa",fobos:"Phobos",dejmos:"Deimos",tetyda:"Tethys",rea:"Rhea",tytan:"Titan",japet:"Iapetus",tytania:"Titania",tryton:"Triton",iss:"International Space Station",betelgeza:"Betelgeuse"};
const common:Record<string,string>={m1:"Crab Nebula",m8:"Lagoon Nebula",m13:"Great Hercules Cluster",m15:"Pegasus Cluster",m16:"Eagle Nebula",m17:"Omega Nebula",m20:"Trifid Nebula",m27:"Dumbbell Nebula",m31:"Andromeda Galaxy",m33:"Triangulum Galaxy",m42:"Orion Nebula",m44:"Beehive Cluster",m45:"Pleiades",m51:"Whirlpool Galaxy",m57:"Ring Nebula",m63:"Sunflower Galaxy",m64:"Black Eye Galaxy",m76:"Little Dumbbell Nebula",m81:"Bode's Galaxy",m82:"Cigar Galaxy",m97:"Owl Nebula",m101:"Pinwheel Galaxy",m104:"Sombrero Galaxy",m74:"Phantom Galaxy",m77:"Cetus A",m83:"Southern Pinwheel Galaxy",m94:"Cat’s Eye Galaxy",m102:"Spindle Galaxy",m106:"Messier 106"};
const catalogueTypes:Record<string,string>={
 "Galaktyka":"Galaxy","Galaktyka spiralna z poprzeczką":"Barred spiral galaxy","Perseusz A":"Perseus A","Mgławica Motyl":"Butterfly Nebula",
 "Gromada z mgławicą":"Cluster with nebula","Nakładające się galaktyki":"Overlapping galaxies","Mgławica planetarna":"Planetary nebula",
 "Gromada kulista":"Globular cluster","Gromada otwarta":"Open cluster","Mgławica Zmienna Hubble’a":"Hubble's Variable Nebula",
 "Obszar gwiazdotwórczy w M33":"Star-forming region in M33","Para galaktyk":"Galaxy pair","Obszar powstawania gwiazd":"Star-forming region",
 "Galaktyki Czułki":"Antennae Galaxies","Grupa galaktyk":"Galaxy group","Mgławica refleksyjna":"Reflection nebula",
 "Mgławica emisyjna":"Emission nebula","Pozostałość po supernowej":"Supernova remnant","Obszar zjonizowanego wodoru":"Ionised hydrogen region","Mgławica":"Nebula"
};
export function translatedCatalogueName(name:string){
 const [prefix,...suffix]=name.split(" · ");
 const type=suffix.join(" · ");
 if(/^NGC\s+\d+$/i.test(prefix)&&Object.hasOwn(catalogueTypes,type))return prefix+" · "+catalogueTypes[type];
 return name;
}
export function englishObjectName(object:Pick<SkyObject,"id"|"name"|"messier">){
 if(object.id.startsWith("user-"))return object.name;
 if(solar[object.id])return solar[object.id];
 const m=object.messier??(/^m\d+$/.test(object.id)?Number(object.id.slice(1)):undefined);
 return m?common["m"+m]??"Messier "+m:translatedCatalogueName(object.name);
}
export function displayObjectName(object:Pick<SkyObject,"id"|"name"|"messier">,language:"pl"|"en"){return language==="en"?englishObjectName(object):object.name}
export const englishNotes:Record<string,string>={
 "hip-71683":"Rigil Kentaurus is the brighter star in the Alpha Centauri AB pair. Its spectral type resembles the Sun's.",
 "hip-71681":"Toliman is the cooler, orange member of Alpha Centauri AB. Both stars orbit their common centre of mass.",
 "hyg-70666":"The closest star to the Sun is about 4.25 light-years away. This red dwarf is too faint to see with the naked eye.",
 io:"Io's volcanoes are powered by tidal heating as Jupiter's gravity repeatedly stretches and compresses its interior.",
 europa:"A salty ocean likely lies beneath Europa's fractured icy crust, which is marked by long intersecting bands.",
 ganimedes:"The largest moon in the Solar System is wider than Mercury and generates its own magnetic field.",
 kallisto:"Callisto's ancient cratered surface includes the enormous multi-ring Valhalla impact basin.",
 merkury:"The smallest planet stays close to the Sun in our sky. Look for it low above an unobstructed horizon after sunset or before sunrise.",
 wenus:"Its clouds reflect much of the sunlight. A telescope reveals Venus's phases; its apparent disc is generally larger when the crescent is thinner.",
 mars:"Iron oxides on Mars give it its rusty colour. Around opposition, look for the bright polar caps.",
 jowisz:"Jupiter's four largest moons change their arrangement even within a single evening. Compare their positions a few hours apart.",
 saturn:"Saturn's rings consist of countless ice particles and rocky fragments. Their apparent tilt changes as Saturn orbits the Sun.",
 uran:"Uranus rotates almost on its side, producing exceptionally long polar days and nights.",
 neptun:"The farthest planet moves slowly against the background stars. Compare its position over several nights.",
 ksiezyc:"Look along the boundary between light and shadow, where the low Sun casts long shadows from mountains and crater walls.",
 slonce:"Our nearest star provides Earth with light and heat. Direct viewing requires an appropriate certified solar filter designed for the equipment.",
 m31:"Under a dark sky, Andromeda appears as an elongated smudge. Binoculars reveal its bright centre; the disc extends far beyond the visible glow.",
 m42:"The Orion Nebula lies in Orion's sword. Try resolving the Trapezium stars, which illuminate the surrounding gas.",
 m45:"The Pleiades span a large area of sky. Low magnification helps fit the entire cluster in view. Blue streaks in photographs are light scattered by dust.",
 m57:"The Ring Nebula is a gaseous shell shed by an ageing star. Look for its darker centre through a telescope.",
 m13:"The Great Hercules Cluster has a bright, compact centre. Individual stars are easiest to resolve around its edges.",
 iss:"The International Space Station is a crewed laboratory in Earth orbit. When sunlit during a pass, it can appear as a bright point."
};

const syncStatuses:Record<string,string>={"Zapisany katalog":"Saved catalogue","Tryb lokalny":"Local mode","Katalog aktualny":"Catalogue up to date","Aktualizacja odłożona":"Update postponed","Dostępna aktualizacja katalogu":"Catalogue update available","Katalog się zmienił. Sprawdź ponownie.":"Catalogue changed. Check again.","Brak miejsca na zapis katalogu":"Insufficient storage for catalogue","Katalog częściowy":"Partial catalogue","Ostatnia kopia Atlasu":"Last saved Atlas copy","Katalog lokalny":"Local catalogue","Odświeżanie…":"Refreshing…"};
export function englishSyncStatus(status:string){return Object.hasOwn(syncStatuses,status)?syncStatuses[status]:status}

/** Reviewed translations for the original offline editorial notes. Match exact
 * text, not just slug: a later CMS edit must never inherit an obsolete translation. */
const baselineTranslations:Record<string,string>={
 "Jasna gwiazda zmienna, charakterystyczny czerwonawy kolor.":"Bright variable star with a characteristic reddish colour.",
 "Lornetka: mała poświata; rozdzielenie gwiazd wymaga teleskopu.":"Binoculars reveal a small glow; resolving individual stars requires a telescope.",
 "Rozmyta mgławica; ciemne niebo pomaga.":"Diffuse nebula; a dark sky improves visibility.",
 "W lornetce słaba, nierozdzielona gromada.":"A faint, unresolved cluster in binoculars.",
 "Pod bardzo ciemnym niebem także gołym okiem; rozległa, słaba poświata.":"Visible even to the naked eye under very dark skies; an extended, faint glow.",
 "Najjaśniejsza część mgławicy pod ciemnym niebem; lornetka pokaże więcej.":"The brightest part of the nebula is visible under dark skies; binoculars reveal more.",
 "Jasna gromada otwarta, szerokie pole widzenia.":"A bright open cluster; use a wide field of view.",
 "Mała mgławica planetarna; potrzebne powiększenie.":"A small planetary nebula; magnification is needed.",
 "Galaktyka o słabej powierzchniowej jasności.":"A galaxy with low surface brightness.",
 "Galaktyka, wymaga ciemnego nieba.":"A galaxy that benefits from dark skies.",
 "W ramieniu Galaktyki Trójkąta (M33) młode gwiazdy rozświetlają obłok wodoru. Mgławica zajmuje niespełna dwie minuty łuku. Wybierz „Zbliż”, żeby zobaczyć szczegóły na mapie, lub „Zdjęcie”, żeby otworzyć kadr Hubble’a.":"Young stars illuminate a hydrogen cloud in an arm of the Triangulum Galaxy (M33). The nebula spans just under two arcminutes."
};
export function translatedBaselineNote(text:string){return Object.hasOwn(baselineTranslations,text)?baselineTranslations[text]:undefined}

const iauNames:Record<string,string>={And:"Andromeda",Ant:"Antlia",Aps:"Apus",Aqr:"Aquarius",Aql:"Aquila",Ara:"Ara",Ari:"Aries",Aur:"Auriga",Boo:"Boötes",Cae:"Caelum",Cam:"Camelopardalis",Cnc:"Cancer",CVn:"Canes Venatici",CMa:"Canis Major",CMi:"Canis Minor",Cap:"Capricornus",Car:"Carina",Cas:"Cassiopeia",Cen:"Centaurus",Cep:"Cepheus",Cet:"Cetus",Cha:"Chamaeleon",Cir:"Circinus",Col:"Columba",Com:"Coma Berenices",CrA:"Corona Australis",CrB:"Corona Borealis",Crv:"Corvus",Crt:"Crater",Cru:"Crux",Cyg:"Cygnus",Del:"Delphinus",Dor:"Dorado",Dra:"Draco",Equ:"Equuleus",Eri:"Eridanus",For:"Fornax",Gem:"Gemini",Gru:"Grus",Her:"Hercules",Hor:"Horologium",Hya:"Hydra",Hyi:"Hydrus",Ind:"Indus",Lac:"Lacerta",Leo:"Leo",LMi:"Leo Minor",Lep:"Lepus",Lib:"Libra",Lup:"Lupus",Lyn:"Lynx",Lyr:"Lyra",Men:"Mensa",Mic:"Microscopium",Mon:"Monoceros",Mus:"Musca",Nor:"Norma",Oct:"Octans",Oph:"Ophiuchus",Ori:"Orion",Pav:"Pavo",Peg:"Pegasus",Per:"Perseus",Phe:"Phoenix",Pic:"Pictor",Psc:"Pisces",PsA:"Piscis Austrinus",Pup:"Puppis",Pyx:"Pyxis",Ret:"Reticulum",Sge:"Sagitta",Sgr:"Sagittarius",Sco:"Scorpius",Scl:"Sculptor",Sct:"Scutum",Ser:"Serpens",Sex:"Sextans",Tau:"Taurus",Tel:"Telescopium",Tri:"Triangulum",TrA:"Triangulum Australe",Tuc:"Tucana",UMa:"Ursa Major",UMi:"Ursa Minor",Vel:"Vela",Vir:"Virgo",Vol:"Volans",Vul:"Vulpecula"};
const englishConstellations=new Map(CONSTELLATIONS.flatMap(c=>[[c.id,iauNames[c.id]??c.name],[c.name,iauNames[c.id]??c.name]]));
englishConstellations.set("Trójkąt Letni","Summer Triangle");
export function displayConstellation(name:string,language:"pl"|"en"){return language==="en"?englishConstellations.get(name)??name:name}
