import {parseObservation,parseHeroCrop,type AtlasObservationConfig,type HeroCrop} from "./observation-config";
export const ATLAS_CATEGORIES = {
  planety: "Planety i planety karłowate",
  "obiekty-sztuczne": "Satelity i stacje kosmiczne",
  ksiezyce: "Księżyce",
  "male-ciala": "Komety i planetoidy",
  gwiazdy: "Gwiazdy",
  egzoplanety: "Egzoplanety",
  mglawice: "Mgławice",
  galaktyki: "Galaktyki",
  "czarne-dziury": "Czarne dziury i kwazary",
  gromady: "Gromady i struktury",
} as const;

export const ATLAS_LEVELS = {
  CATALOGUE: "Katalogowy",
  ENCYCLOPEDIA: "Encyklopedyczny",
  EDUCATION: "Naukowo-edukacyjny",
} as const;

export const ATLAS_REGIONS = {
  "bliski-kosmos": "Bliski kosmos",
  "uklad-sloneczny": "Układ Słoneczny",
  "droga-mleczna": "Droga Mleczna",
  "gleboki-kosmos": "Poza Drogą Mleczną",
} as const;
export type AtlasRegion = keyof typeof ATLAS_REGIONS;
export type AtlasCategory = keyof typeof ATLAS_CATEGORIES;
export type AtlasLevel = keyof typeof ATLAS_LEVELS;

export type Measurement = {
  parameter: string;
  value: number | null;
  unit: string | null;
  uncertaintyLow: number | null;
  uncertaintyHigh: number | null;
  sourceUrl: string | null;
  qualification: string | null;
};

export type AtlasImage = { url: string; credit: string; license: string; sourceUrl: string; caption?: string };
export type AtlasChapter = { title: string; body: string; image: AtlasImage | null };

export type AtlasDraft = {
  name: string;
  category: AtlasCategory;
  region?: AtlasRegion;
  level: AtlasLevel;
  slug: string;
  catalogueKey: string | null;
  aliases: string[];
  summary: string;
  body: string;
  sources: { label: string; url: string }[];
  image: AtlasImage | null;
  chapters?: AtlasChapter[];
  measurements: Measurement[];
  observation?: AtlasObservationConfig;
  heroCrop?: HeroCrop;
};

export type AtlasOperation = "DRAFT" | "REVIEW" | "PUBLISH" | "RESTORE";

function record(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Oczekiwano obiektu.");
  return input as Record<string, unknown>;
}

function field(value: unknown, label: string, limit: number, required = false): string {
  if (value != null && typeof value !== "string") throw new Error(`${label}: oczekiwano tekstu.`);
  const result = typeof value === "string" ? value.trim() : "";
  if (result.length > limit || (required && !result)) {
    throw new Error(`${label}: ${required ? "podaj od 1" : "maksymalnie"} ${limit} znaków.`);
  }
  return result;
}

export function atlasHttpsUrl(value: unknown): string {
  const cleaned = field(value, "Adres URL", 2000, true);
  let url: URL;
  try { url = new URL(cleaned); } catch { throw new Error("Podaj poprawny adres HTTPS."); }
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Podaj poprawny adres HTTPS.");
  return url.href;
}

function list(value: unknown, label: string, limit: number): unknown[] {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > limit) throw new Error(`${label}: maksymalnie ${limit} pozycji.`);
  return value;
}

function number(value: unknown, label: string): number | null {
  if (value == null) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${label}: podaj skończoną liczbę.`);
  return value;
}

function parseImage(input: unknown): AtlasImage | null {
  if (!input) return null;
  const image = record(input);
  const caption = field(image.caption, "Podpis zdjęcia", 1200);
  return { url: atlasHttpsUrl(image.url), credit: field(image.credit, "Autor zdjęcia", 240, true),
    license: field(image.license, "Licencja zdjęcia", 150, true), sourceUrl: atlasHttpsUrl(image.sourceUrl), ...(caption ? {caption} : {}) };
}
export function parseAtlasDraft(input: unknown): AtlasDraft {
  const data = record(input);
  const name = field(data.name, "Nazwa", 150, true);
  const slug = field(data.slug, "Adres karty", 120, true);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Adres karty może zawierać małe litery ASCII, cyfry i łączniki.");
  if (typeof data.category !== "string" || !Object.hasOwn(ATLAS_CATEGORIES, data.category)) throw new Error("Wybierz kategorię.");
  if (typeof data.level !== "string" || !Object.hasOwn(ATLAS_LEVELS, data.level)) throw new Error("Wybierz poziom karty.");
  const catalogueKey = field(data.catalogueKey, "Identyfikator katalogowy", 160).toLowerCase().replace(/\s+/g, " ") || null;
  if (data.region != null && data.region !== "" && (typeof data.region !== "string" || !Object.hasOwn(ATLAS_REGIONS, data.region))) throw new Error("Wybierz poprawny dział Atlasu.");
  const chapters = list(data.chapters, "Rozdziały", 24).map(item => { const row = record(item); return { title: field(row.title, "Tytuł rozdziału", 180, true), body: field(row.body, "Treść rozdziału", 15000, true), image: parseImage(row.image) }; });

  const observation=parseObservation(data.observation),heroCrop=parseHeroCrop(data.heroCrop);
  if(observation?.kind==="iss"&&slug!=="iss")throw Error("Tracker ISS jest przeznaczony tylko dla ISS.");
  return {
    name, slug, catalogueKey,
    ...(observation!==undefined?{observation}:{}),
    ...(heroCrop!==undefined?{heroCrop}:{}),
    category: data.category as AtlasCategory,
    ...(data.region ? { region: data.region as AtlasRegion } : {}),
    level: data.level as AtlasLevel,
    aliases: [...new Set(list(data.aliases, "Aliasy", 40).map(value => field(value, "Alias", 120, true)))],
    summary: field(data.summary, "Opis skrócony", 1200),
    body: field(data.body, "Opracowanie", 30000),
    sources: list(data.sources, "Źródła", 40).map(item => {
      const row = record(item);
      return { label: field(row.label, "Nazwa źródła", 220, true), url: atlasHttpsUrl(row.url) };
    }),
    image: parseImage(data.image),
    ...(chapters.length ? { chapters } : {}),
    measurements: list(data.measurements, "Parametry", 80).map(item => {
      const row = record(item);
      const parameter = field(row.parameter, "Nazwa parametru", 100, true);
      const value = number(row.value, parameter);
      const unit = field(row.unit, "Jednostka", 50) || null;
      const sourceUrl = row.sourceUrl ? atlasHttpsUrl(row.sourceUrl) : null;
      const uncertaintyLow = number(row.uncertaintyLow, "Niepewność dolna");
      const uncertaintyHigh = number(row.uncertaintyHigh, "Niepewność górna");
      if (value !== null && (!unit || !sourceUrl)) throw new Error(`${parameter}: liczba wymaga jednostki i źródła.`);
      if ((uncertaintyLow ?? 0) < 0 || (uncertaintyHigh ?? 0) < 0) throw new Error(`${parameter}: niepewność musi być nieujemna.`);
      if (value === null && (uncertaintyLow !== null || uncertaintyHigh !== null)) throw new Error(`${parameter}: niepewność wymaga podania wartości.`);
      return { parameter, value, unit, sourceUrl, uncertaintyLow, uncertaintyHigh, qualification: field(row.qualification, "Uwagi pomiaru", 300) || null };
    }),
  };
}

export function assertReadyForAtlasReview(draft: AtlasDraft) {
  if (!draft.summary || !draft.sources.length) throw new Error("Uzupełnij opis i co najmniej jedno źródło.");
  if (draft.level !== "CATALOGUE" && !draft.body && !draft.chapters?.length) throw new Error("Ten poziom karty wymaga opracowania.");
}
