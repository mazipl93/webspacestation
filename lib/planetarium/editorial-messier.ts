// Original WSS observing descriptions derived from the bundled d3-celestial
// Messier catalogue (BSD-3-Clause). Dimensions/magnitudes are estimates, not
// observing guarantees. Individual historical and morphology notes checked
// against NASA Hubble Messier catalogue:
// https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/
import type {MessierRecord} from "./messier";
type Pair=readonly [string,string];
const special:Record<number,Pair>={
 1:["Pozostałość po wybuchu supernowej. Rozprężające się włókna gazu otaczają centralny pulsar.","A supernova remnant. Expanding filaments of gas surround its central pulsar."],
 3:["Gęsta gromada kulista, pierwszy obiekt katalogu odkryty przez samego Charlesa Messiera.","A dense globular cluster, the first catalogue object discovered by Charles Messier himself."],
 6:["Gromada Motyl. Szerokie pole pozwala dostrzec układ jasnych gwiazd przypominający skrzydła.","The Butterfly Cluster. A wide field reveals the arrangement of bright stars resembling wings."],
 7:["Gromada Ptolemeusza rozciąga się na dużym obszarze nieba. Najlepiej zacząć od lornetki.","Ptolemy's Cluster covers a large area of sky. Binoculars are a good starting point."],
 8:["Obłoki gazu w Mgławicy Laguna są oświetlane przez młode gwiazdy. W ciemnym niebie warto szukać jasnej części mgławicy.","Young stars illuminate the Lagoon Nebula's gas clouds. Under dark skies, look for the brightest part of the nebula."],
 11:["Gromada Dzika Kaczka to zwarte skupisko gwiazd. Teleskop ułatwia rozdzielenie jej gęstego centrum.","The Wild Duck Cluster is a compact concentration of stars. A telescope helps resolve its crowded centre."],
 13:["W Wielkiej Gromadzie Herkulesa najłatwiej rozdzielić gwiazdy na obrzeżach jasnego centrum.","Individual stars in the Great Hercules Cluster are easiest to resolve around the edges of its bright centre."],
 16:["Mgławica Orzeł jest miejscem powstawania gwiazd. Słynne Filary Stworzenia to jedynie niewielka część rozległego obłoku.","The Eagle Nebula is a star-forming region. The famous Pillars of Creation are only a small portion of the larger cloud."],
 20:["Ciemne pasma pyłu dzielą jasny gaz Mgławicy Trójlistna Koniczyna. Fotografie ujawniają więcej struktury niż obserwacja wzrokowa.","Dark dust lanes divide the bright gas in the Trifid Nebula. Photographs reveal more structure than visual observing."],
 24:["Obłok gwiazd w Strzelcu. To nie pojedyncza gromada, lecz okno w pyle Drogi Mlecznej, przez które widać odległe gwiazdy.","The Sagittarius Star Cloud is not a single cluster, but a window through Milky Way dust revealing distant stars."],
 27:["Mgławica Hantle to rozprężająca się otoczka gazu odrzucona przez starzejącą się gwiazdę.","The Dumbbell Nebula is an expanding shell of gas shed by an ageing star."],
 31:["Galaktyka Andromedy ma jasne centrum i rozległy dysk. W lornetce pod ciemnym niebem widać jej wydłużoną poświatę.","The Andromeda Galaxy has a bright centre and an extended disc. Binoculars reveal its elongated glow under dark skies."],
 33:["Galaktyka Trójkąta ma rozległy, słaby dysk. Duża jasność całkowita nie oznacza łatwej widoczności jego ramion.","The Triangulum Galaxy has a broad, faint disc. Its integrated brightness does not make its arms easy to see."],
 40:["Para gwiazd widocznych blisko siebie na niebie. Historyczny wpis Messiera nie oznacza mgławicy ani gromady.","Two stars appear close together in the sky. This historical Messier entry is neither a nebula nor a cluster."],
 43:["Mgławica de Mairana sąsiaduje z M42 i należy do kompleksu gwiazdotwórczego w Orionie.","De Mairan's Nebula lies next to M42 in the Orion star-forming complex."],
 44:["Żłóbek, zwany też Praesepe, to rozległa gromada otwarta. Lornetka obejmuje ją lepiej niż duże powiększenie.","The Beehive Cluster, also called Praesepe, is an extended open cluster. Binoculars frame it better than high magnification."],
 45:["Plejady są rozległą gromadą otwartą. Błękitna mgławica na zdjęciach powstaje przez rozpraszanie światła na pyle.","The Pleiades are an extended open cluster. Their blue nebulosity in photographs is starlight scattered by dust."],
 46:["Gromada otwarta widoczna w bogatym polu gwiazd. Mgławica planetarna w tym samym polu nie musi należeć do gromady.","An open cluster in a rich star field. The planetary nebula seen in the same field need not belong to the cluster."],
 51:["Galaktyka Wir oddziałuje grawitacyjnie z sąsiednią galaktyką. W ramionach spiralnych powstają nowe gwiazdy.","The Whirlpool Galaxy interacts gravitationally with its companion. New stars form along its spiral arms."],
 54:["Gromada kulista związana z galaktyką karłowatą w Strzelcu, będącą satelitą Drogi Mlecznej.","A globular cluster associated with the Sagittarius dwarf galaxy, a satellite of the Milky Way."],
 57:["Mgławica Pierścień jest gazową pozostałością po ewolucji gwiazdy podobnej do Słońca.","The Ring Nebula is a gaseous remnant of a Sun-like star's evolution."],
 63:["Galaktyka Słonecznik ma niejednorodne, fragmentaryczne ramiona spiralne, wyraźne na fotografiach.","The Sunflower Galaxy has fragmented spiral structure visible in photographs."],
 64:["Galaktyka Czarne Oko zawdzięcza nazwę ciemnemu pasmu pyłu na tle jasnej części dysku.","The Black Eye Galaxy takes its name from a dark dust band against the bright inner disc."],
 65:["Członkini Trypletu Lwa. Warto poszukać pobliskich M66 i NGC 3628 w tym samym polu widzenia.","A member of the Leo Triplet. Look for nearby M66 and NGC 3628 in the same field."],
 66:["Galaktyka Trypletu Lwa o niesymetrycznych ramionach. Jej sąsiadką na niebie jest M65.","A Leo Triplet galaxy with asymmetric arms. M65 lies nearby in the sky."],
 67:["Gromada otwarta zawierająca wyjątkowo stare gwiazdy jak na obiekty tego typu.","An open cluster with an unusually old stellar population for this class of object."],
 73:["Asteryzm czterech gwiazd, czyli przypadkowy układ widoczny na niebie, a nie potwierdzona fizyczna gromada.","A four-star asterism, an apparent pattern in the sky rather than a confirmed physical cluster."],
 74:["Galaktyka Widmo jest widoczna niemal od strony bieguna dysku. Jej ramiona mają małą jasność powierzchniową.","The Phantom Galaxy is seen nearly face-on. Its arms have low surface brightness."],
 76:["Małe Hantle to niewielka mgławica planetarna. Jej dwubiegunowa struktura wyróżnia się na długich ekspozycjach.","The Little Dumbbell is a small planetary nebula. Its bipolar structure stands out in long exposures."],
 78:["Mgławica refleksyjna: pył rozprasza światło pobliskich gwiazd, zamiast świecić wyłącznie wskutek jonizacji gazu.","A reflection nebula: dust scatters light from nearby stars rather than glowing solely through gas ionisation."],
 81:["Galaktyka Bodego ma jasne centrum. W szerokim polu można odnaleźć również sąsiednią M82.","Bode's Galaxy has a bright centre. A wide field can also include neighbouring M82."],
 82:["Galaktyka Cygaro słynie z intensywnego powstawania gwiazd. Wydłużony kształt odróżnia ją od pobliskiej M81.","The Cigar Galaxy is known for intense star formation. Its elongated shape distinguishes it from nearby M81."],
 87:["Wielka galaktyka eliptyczna w gromadzie w Pannie. W jej centrum znajduje się supermasywna czarna dziura M87*.","A giant elliptical galaxy in the Virgo Cluster. Its centre contains the supermassive black hole M87*."],
 97:["Mgławica Sowa zawdzięcza nazwę dwóm ciemniejszym obszarom widocznym na zdjęciach gazowej otoczki.","The Owl Nebula is named for two darker regions seen in images of its gaseous shell."],
 101:["Galaktyka Wiatraczek jest widoczna niemal od strony bieguna dysku. Rozległe ramiona są znacznie słabsze od jasnego centrum.","The Pinwheel Galaxy is seen almost face-on. Its extended arms are much fainter than the bright centre."],
 102:["W tym katalogu M102 oznacza NGC 5866, Galaktykę Wrzeciono. Dysk przecina wyraźna ciemna smuga pyłu.","In this catalogue M102 denotes NGC 5866, the Spindle Galaxy. A prominent dust lane crosses its disc."],
 104:["Galaktyka Sombrero ma jasne zgrubienie centralne i ciemny pas pyłu widziany niemal z boku.","The Sombrero Galaxy has a bright central bulge and a dark dust lane seen nearly edge-on."],
 110:["Galaktyka satelitarna Andromedy. Na niebie znajduje się blisko rozległego dysku M31.","A satellite galaxy of Andromeda, located close to M31's extended disc in the sky."]
};
const classes:Record<string,Pair>={
 gc:["Gromada kulista to związane grawitacyjnie skupisko gwiazd. W małym teleskopie szukaj poświaty centrum.","A globular cluster is a gravitationally bound concentration of stars. In a small telescope, look for the central glow."],
 oc:["Gromada otwarta to grupa gwiazd o wspólnym pochodzeniu. Niewielkie powiększenie ułatwia dostrzeżenie układu gwiazd.","An open cluster is a group of stars of common origin. Low magnification helps reveal their arrangement."],
 s:["Galaktyka spiralna ma dysk gwiazd, gazu i pyłu. Rozpoznanie ramion wymaga odpowiednich warunków i apertury.","A spiral galaxy has a disc of stars, gas and dust. Resolving its arms requires suitable conditions and aperture."],
 e:["Galaktyka o gładkiej poświacie. Przy obserwacji wzrokowej szukaj przede wszystkim centrum.","A galaxy with a smooth glow. When observing visually, look primarily for its centre."],
 i:["Galaktyka o nieregularnej strukturze. Szczegóły widoczne na zdjęciach mogą być zbyt słabe do obserwacji wzrokowej.","A galaxy with irregular structure. Details seen in photographs may be too faint for visual observation."],
 pn:["Mgławica planetarna jest gazową otoczką gwiazdy w późnym etapie ewolucji. Nie jest planetą.","A planetary nebula is the gaseous shell of a star late in its evolution. It is not a planet."],
 sfr:["Obszar powstawania gwiazd zawiera gaz i pył. Zasięg poświaty zależy od jasności nieba.","A star-forming region contains gas and dust. The extent of its visible glow depends on sky brightness."],
 snr:["Pozostałość po supernowej składa się z materii rozprężającej się po wybuchu gwiazdy.","A supernova remnant contains material expanding after a stellar explosion."],
 rn:["Mgławica refleksyjna zawiera pył rozpraszający światło gwiazd.","A reflection nebula contains dust that scatters starlight."]
};
export function messierEditorial(record:MessierRecord,language:"pl"|"en"){
 const i=language==="pl"?0:1;
 const description=(special[record.n]??classes[record.type])?.[i];
 if(!description)return "";
 const size=record.dim&&/^\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)?$/.test(record.dim)?record.dim.replace(/x/g," × ").replace(/\./g,language==="pl"?",":".")+"′":"";
 const catalogue=[record.mag===null?"":(language==="pl"?"Jasność katalogowa: ":"Catalogue magnitude: ")+record.mag.toLocaleString(language==="pl"?"pl-PL":"en-US")+" mag",size?(language==="pl"?"rozmiar około ":"size approx. ")+size:""].filter(Boolean).join(" · ");
 return description+(catalogue?" "+catalogue+".":"");
}
