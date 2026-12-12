/** SEO + discovery dla narzędzi live WSS (ISS, zorza, starty). */

export type InteractiveToolId =
  | "iss-tracker"
  | "iss-globe-tracker"
  | "aurora-terminal"
  | "rocket-launches";

export type InteractiveToolSeo = {
  id: InteractiveToolId;
  path: `/${string}`;
  /** Tytuł karty / OG (bez sufiksu serwisu). */
  title: string;
  /** Nagłówek H1 na stronie. */
  headline: string;
  /** Meta description (Google, OG, Twitter). */
  description: string;
  longDescription: string;
  /** Akapit pod schema.org WebApplication.abstract (tylko JSON-LD). */
  abstract?: string;
  keywords: string[];
  featureList: string[];
  faq: { question: string; answer: string }[];
  relatedToolIds: InteractiveToolId[];
  ogImageAlt: string;
  sitemapPriority: number;
  sitemapChangeFrequency: "hourly" | "daily" | "weekly";
};

export const INTERACTIVE_TOOLS: Record<InteractiveToolId, InteractiveToolSeo> = {
  "iss-tracker": {
    id: "iss-tracker",
    path: "/mapa",
    title: "ISS na żywo: mapa pozycji i przeloty nad Polską",
    headline: "ISS na żywo: pozycja i widoczne przeloty",
    description:
      "Zobacz, gdzie jest ISS. Mapa co sekundę oblicza pozycję stacji, pokazuje trasę i prędkość. Sprawdź najbliższe widoczne przeloty ISS nad Twoim miastem.",
    longDescription:
      "Mapa pokazuje bieżącą pozycję ISS, przebytą i przewidywaną trasę oraz zasięg horyzontu stacji. Wybierz miasto lub podaj współrzędne, żeby poznać godzinę i kierunek widocznego przelotu. Prognozę podajemy w polskim czasie lokalnym.",
    keywords: [
      "ISS tracker",
      "śledzenie ISS",
      "ISS na żywo",
      "gdzie jest ISS",
      "pozycja ISS",
      "orbita ISS",
      "mapa ISS",
      "Międzynarodowa Stacja Kosmiczna",
      "stacja kosmiczna na żywo",
      "ISS teraz",
      "przelot ISS",
      "mapa startów rakiet",
    ],
    featureList: [
      "Pozycja ISS obliczana co sekundę w przeglądarce z danych orbitalnych",
      "Orbita i parametry lotu stacji",
      "Platformy startowe nadchodzących misji",
      "Integracja z harmonogramem startów WSS",
      "Prognoza widocznych przelotów dla wybranego miejsca",
      "Interaktywna mapa 2D i zasięg horyzontu",
    ],
    faq: [
      {
        question: "Jak śledzić ISS na żywo?",
        answer:
          "Otwórz mapę i włącz Śledź ISS, aby widok podążał za stacją. Przeglądarka przelicza jej pozycję co sekundę z elementów orbity TLE. To prognoza położenia oparta na modelu orbitalnym.",
      },
      {
        question: "Czy mogę zobaczyć ISS gołym okiem?",
        answer:
          "Tak. Szukaj jasnego punktu poruszającego się po niebie. W sekcji „Kiedy zobaczę ISS?” wybierz miejscowość i sprawdź czas, kierunek oraz najwyższe położenie stacji nad horyzontem.",
      },
      {
        question: "Czy mapa pokazuje też starty rakiet?",
        answer:
          "Włącz warstwę Kosmodromy, aby zobaczyć platformy startowe. Godziny nadchodzących misji znajdziesz na stronie Starty rakiet.",
      },
    ],
    relatedToolIds: ["rocket-launches", "aurora-terminal"],
    ogImageAlt: "ISS tracker na żywo · mapa pozycji Międzynarodowej Stacji Kosmicznej",
    sitemapPriority: 0.95,
    sitemapChangeFrequency: "hourly",
  },
  get "iss-globe-tracker"() { return INTERACTIVE_TOOLS["iss-tracker"]; },
  "aurora-terminal": {
    id: "aurora-terminal",
    path: "/zorza",
    title: "Czy dziś będzie zorza? · indeks Kp na żywo",
    headline: "Obserwatorium zorzy polarnej · pogoda kosmiczna",
    description:
      "Monitoruj zorzę polarną na żywo: indeks geomagnetyczny Kp, wiatr słoneczny Bz, prognoza burz i mapa widoczności zorzy w Polsce i na świecie. Dane NOAA.",
    longDescription:
      "Sprawdź szansę na zorzę dziś i w najbliższych godzinach. Terminal łączy indeks Kp, parametry wiatru słonecznego, prognozę NOAA i oficjalną prognozę OVATION. Narzędzie dla łowców zórz i fotografów nocnego nieba.",
    keywords: [
      "zorza polarna",
      "zorza polarna dziś",
      "zorza na żywo",
      "indeks Kp",
      "prognoza zorzy",
      "Kp index",
      "aurora borealis",
      "space weather",
      "pogoda kosmiczna",
      "burza geomagnetyczna",
      "szansa na zorzę",
      "zorza w Polsce",
      "monitor zorzy",
      "wiatr słoneczny Bz",
    ],
    featureList: [
      "Indeks Kp i dane geomagnetyczne na żywo",
      "Wiatr słoneczny i parametr Bz",
      "Oficjalna prognoza OVATION NOAA",
      "Prognoza burz geomagnetycznych NOAA",
    ],
    faq: [
      {
        question: "Co oznacza indeks Kp?",
        answer:
          "Kp to skala aktywności geomagnetycznej od 0 do 9. Wyższe wartości oznaczają większą szansę na zorzę polarną na niższych szerokościach geograficznych, także w Polsce.",
      },
      {
        question: "Kiedy widać zorzę w Polsce?",
        answer:
          "Przy Kp 5+ zorza bywa widoczna w północnej Polsce, przy silniejszych burzach także dalej na południe. Terminal pokazuje aktualne warunki i prognozę na najbliższe godziny.",
      },
      {
        question: "Skąd pochodzą dane w terminalu zorzy?",
        answer:
          "Korzystamy z publicznych źródeł NOAA SWPC i pokrewnych serwisów space weather. Odczyty są odświeżane co około dwie minuty; każdy pomiar ma własny czas.",
      },
    ],
    relatedToolIds: ["iss-tracker", "rocket-launches"],
    ogImageAlt: "Terminal zorzy polarnej · indeks Kp i prognoza aurora na żywo",
    sitemapPriority: 0.95,
    sitemapChangeFrequency: "hourly",
  },
  "rocket-launches": {
    id: "rocket-launches",
    path: "/starty",
    title: "Starty rakiet · harmonogram i odliczanie na żywo",
    headline: "Starty rakiet",
    description:
      "Harmonogram nadchodzących startów rakiet: SpaceX, NASA, ESA i inne. Daty NET, okna startowe, odliczanie na żywo i kontekst każdej misji.",
    longDescription:
      "Śledź, kiedy wystartuje następna rakieta. Karty misji z odliczaniem na żywo, datami NET, informacjami o rakiecie i platformie startowej oraz powiązanymi aktualnościami WSS.",
    keywords: [
      "starty rakiet",
      "harmonogram startów",
      "start rakiety dziś",
      "odliczanie do startu",
      "kiedy start rakiety",
      "SpaceX start",
      "start rakiety na żywo",
      "nadchodzące starty",
      "termin startu rakiety",
      "NET start rakiety",
      "plan startów SpaceX",
      "launch schedule",
    ],
    featureList: [
      "Nadchodzące starty z odliczaniem na żywo",
      "Daty NET i okna startowe przy każdej misji",
      "Informacje o misji, rakiecie i platformie",
      "Powiązane aktualności i kontekst redakcyjny",
    ],
    faq: [
      {
        question: "Jak sprawdzić, kiedy jest następny start rakiety?",
        answer:
          "Na stronie Starty rakiet zobaczysz listę nadchodzących misji z datą NET, oknem startowym i odliczaniem. Najbliższy start jest wyróżniony na stronie głównej w Centrum operacyjnym.",
      },
      {
        question: "Czy odliczanie do startu jest na żywo?",
        answer:
          "Tak. Licznik aktualizuje się automatycznie i uwzględnia fazy odliczania, okna startowego oraz opóźnień, gdy agencja je zgłosi.",
      },
      {
        question: "Gdzie zobaczę skąd startuje rakieta?",
        answer:
          "Przy każdym starcie podajemy platformę i kosmodrom. Mapę platform startowych i pozycję ISS znajdziesz w ISS trackerze na /mapa.",
      },
    ],
    relatedToolIds: ["iss-tracker", "aurora-terminal"],
    ogImageAlt: "Starty rakiet · harmonogram i odliczanie na żywo",
    sitemapPriority: 0.92,
    sitemapChangeFrequency: "hourly",
  },
};

export function getInteractiveTool(id: InteractiveToolId): InteractiveToolSeo {
  return INTERACTIVE_TOOLS[id];
}

export function getInteractiveToolByPath(path: string): InteractiveToolSeo | null {
  return (
    Object.values(INTERACTIVE_TOOLS).find((tool) => tool.path === path) ?? null
  );
}

export function getRelatedTools(id: InteractiveToolId): InteractiveToolSeo[] {
  const tool = INTERACTIVE_TOOLS[id];
  return tool.relatedToolIds.map((relatedId) => INTERACTIVE_TOOLS[relatedId]);
}

/** Ścieżki narzędzi live — wyższy priorytet w sitemap. */
export const INTERACTIVE_TOOL_PATHS = Array.from(new Set(Object.values(INTERACTIVE_TOOLS).map(t=>t.path)));
