import type {AtlasRegion} from "./editorial";
export const ATLAS_PATH = "/atlas-kosmosu";

interface AtlasObject {
  id: string;
  name: string;
  kind: string;
  description: string;
  articleSlug?: string;
  source?: string;
}

interface AtlasGroup {
  slug: AtlasRegion;
  title: string;
  description: string;
  objects: AtlasObject[];
}

export const atlasGroups: AtlasGroup[] = [
  {
    slug: "bliski-kosmos",
    title: "Bliski kosmos",
    description: "Od orbity okołoziemskiej do Księżyca. Tu krążą satelity i stacje kosmiczne, a dalej zaczyna się droga ku innym planetom.",
    objects: [
      { id:"ksiezyc",name:"Księżyc",kind:"Naturalny satelita",description:"Jaśniejsze wyżyny i ciemniejsze równiny tworzą wzór, który można dostrzec gołym okiem. Ciemne obszary nazwano morzami, choć są to równiny zastygłej lawy.",source:"https://science.nasa.gov/moon/facts/" },
      { id:"iss",name:"Międzynarodowa Stacja Kosmiczna (ISS)",kind:"Stacja kosmiczna",description:"ISS krąży wokół Ziemi. Astronauci prowadzą na pokładzie eksperymenty w mikrograwitacji, a z Polski podczas niektórych przelotów można zobaczyć stację jako jasny punkt przemieszczający się po niebie.",articleSlug:"nasa-zatopi-iss-point-nemo-kosmiczne-wysypisko-ocean-spokojny",source:"https://www.nasa.gov/international-space-station/" },
    ],
  },
  {
    slug: "uklad-sloneczny",
    title: "Układ Słoneczny",
    description: "Słońce, planety, planetoidy i komety. Za orbitami planet wiatr słoneczny dociera aż do heliopauzy, gdzie ustępuje ośrodkowi międzygwiazdowemu.",
    objects: [
      { id:"uran",name:"Uran",kind:"Lodowy olbrzym",description:"Uran obraca się niemal na boku. Ma też pierścienie i własne księżyce. Teleskopy badają lód na ich powierzchni, żeby dowiedzieć się, co dzieje się w tym odległym układzie.",articleSlug:"skad-na-ksiezycach-urana-bierze-sie-dwutlenek-wegla-nowe-badanie-przybliza-naukowcow-do-rozwiazania-wieloletniej-zagadki",source:"https://science.nasa.gov/uranus/" },
      { id:"240p-neat",name:"240P/NEAT",kind:"Kometa",description:"Gdy kometa zbliża się do Słońca, z jej jądra uwalniają się gaz i pył. Zdarza się, że samo jądro rozpada się na fragmenty. Astronomowie mogą wtedy śledzić, jak oddalają się od siebie.",articleSlug:"kometa-240p-neat-rozpad-komety-samozniszczenie" },
    ],
  },
  {
    slug: "droga-mleczna",
    title: "Droga Mleczna",
    description: "Poza Układem Słonecznym, w naszej galaktyce. Są tu inne gwiazdy, ich planety i obłoki gazu oraz pyłu, z których powstają nowe gwiazdy.",
    objects: [
      { id:"gj-504-b",name:"GJ 504 b",kind:"Egzoplaneta",description:"Ta planeta krąży wokół innej gwiazdy niż Słońce. Jej światło można oddzielić od blasku gwiazdy, a obserwacje w podczerwieni pomagają badać atmosferę.",articleSlug:"slone-chmury-rozowa-planeta-gj504b-jwst",source:"https://science.nasa.gov/exoplanets/what-is-an-exoplanet/" },
      { id:"sagittarius-c",name:"Sagittarius C",kind:"Obszar powstawania gwiazd",description:"W pobliżu centrum Drogi Mlecznej gaz i pył skrywają młode gwiazdy. W podczerwieni teleskop może zobaczyć część tego, co znika na zdjęciach w świetle widzialnym.",articleSlug:"niebieska-plama-sagittarius-c-supernowa" },
      { id:"hd-135344b",name:"HD 135344B",kind:"Młoda gwiazda",description:"Wokół młodej gwiazdy znajduje się dysk gazu i pyłu. Jego struktura może zdradzać obecność formującej się planety, nawet gdy samej planety trudno wypatrzyć.",articleSlug:"hd-135344b-nowe-dowody-na-formowanie-planety" },
    ],
  },
  {
    slug: "gleboki-kosmos",
    title: "Poza Drogą Mleczną",
    description: "Inne galaktyki, ich gromady i przestrzeń pomiędzy nimi. Tu znajdziesz także kwazary, wyjątkowo jasne centra odległych galaktyk.",
    objects: [
      { id:"m104",name:"Galaktyka Sombrero (M104)",kind:"Galaktyka",description:"Jasne centrum otacza dysk z pasem pyłu. Z Ziemi widzimy go niemal z boku, dlatego galaktyka przypomina kapelusz.",articleSlug:"galaktyka-sombrero-decam-nowe-zdjecie-2026" },
      { id:"j2318",name:"Kwazar J2318",kind:"Kwazar",description:"Kwazar to bardzo jasne centrum galaktyki. Światło powstaje, gdy materia opada w kierunku supermasywnej czarnej dziury. Obserwacje J2318 pozwalają badać także materię wyrzucaną z okolicy centrum.",articleSlug:"kwazar-j2318-rekordowy-wyplyw-materii",source:"https://science.nasa.gov/mission/hubble/science/science-behind-the-discoveries/hubble-quasars/" },
    ],
  },
];

export function canonicalAtlasTag(tag: string) {
  const name = tag.toLowerCase();
  for (const group of atlasGroups) {
    const object = group.objects.find(entry=>entry.name.toLowerCase()===name);
    if (object) return object.name;
  }
  return tag;
}

export function atlasLinkForArticle(slug: string, tags: string[] = []) {
  for (const group of atlasGroups) {
    const object = group.objects.find(entry => entry.articleSlug === slug || tags.includes(entry.name));
    if (object) return { href: `${ATLAS_PATH}/${group.slug}`, name:object.name };
  }
  return null;
}
