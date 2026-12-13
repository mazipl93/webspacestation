// Named anchors matched to HYG v41 compact catalogue (<=0.025 deg).
// Coordinates and magnitudes: HYG, CC BY-SA 4.0; see public/planetarium/CREDITS.txt.
export type NamedStar={id:string;name:string;alias:string;con:string;ra:number;dec:number;mag:number;pc?:number;spectrum?:string};
import extras from "../../data/planetarium/hyg-names.json";
export const NAMED_STARS:readonly NamedStar[]=[
 {
  "id": "sirius",
  "name": "Syriusz",
  "alias": "Sirius",
  "con": "Wielki Pies",
  "ra": 101.287,
  "dec": -16.716,
  "mag": -1.44
 },
 {
  "id": "vega",
  "name": "Wega",
  "alias": "Vega",
  "con": "Lutnia",
  "ra": 279.235,
  "dec": 38.784,
  "mag": 0.03
 },
 {
  "id": "polaris",
  "name": "Gwiazda Polarna",
  "alias": "Polaris",
  "con": "Mała Niedźwiedzica",
  "ra": 37.946,
  "dec": 89.264,
  "mag": 1.97
 },
 {
  "id": "capella",
  "name": "Kapella",
  "alias": "Capella",
  "con": "Woźnica",
  "ra": 79.172,
  "dec": 45.998,
  "mag": 0.08
 },
 {
  "id": "rigel",
  "name": "Rigel",
  "alias": "Beta Orionis",
  "con": "Orion",
  "ra": 78.634,
  "dec": -8.202,
  "mag": 0.18
 },
 {
  "id": "betelgeza",
  "name": "Betelgeza",
  "alias": "Betelgeuse",
  "con": "Orion",
  "ra": 88.793,
  "dec": 7.407,
  "mag": 0.45
 },
 {
  "id": "bellatrix",
  "name": "Bellatrix",
  "alias": "Gamma Orionis",
  "con": "Orion",
  "ra": 81.283,
  "dec": 6.35,
  "mag": 1.64
 },
 {
  "id": "mintaka",
  "name": "Mintaka",
  "alias": "Delta Orionis",
  "con": "Orion",
  "ra": 83.002,
  "dec": -0.299,
  "mag": 2.25
 },
 {
  "id": "alnilam",
  "name": "Alnilam",
  "alias": "Epsilon Orionis",
  "con": "Orion",
  "ra": 84.053,
  "dec": -1.202,
  "mag": 1.69
 },
 {
  "id": "alnitak",
  "name": "Alnitak",
  "alias": "Zeta Orionis",
  "con": "Orion",
  "ra": 85.19,
  "dec": -1.943,
  "mag": 1.74
 },
 {
  "id": "saiph",
  "name": "Saiph",
  "alias": "Kappa Orionis",
  "con": "Orion",
  "ra": 86.939,
  "dec": -9.67,
  "mag": 2.07
 },
 {
  "id": "aldebaran",
  "name": "Aldebaran",
  "alias": "Alpha Tauri",
  "con": "Byk",
  "ra": 68.98,
  "dec": 16.509,
  "mag": 0.87
 },
 {
  "id": "elnath",
  "name": "Elnath",
  "alias": "Beta Tauri",
  "con": "Byk",
  "ra": 81.573,
  "dec": 28.607,
  "mag": 1.65
 },
 {
  "id": "deneb",
  "name": "Deneb",
  "alias": "Alpha Cygni",
  "con": "Łabędź",
  "ra": 310.358,
  "dec": 45.28,
  "mag": 1.25
 },
 {
  "id": "sadr",
  "name": "Sadr",
  "alias": "Gamma Cygni",
  "con": "Łabędź",
  "ra": 305.557,
  "dec": 40.257,
  "mag": 2.23
 },
 {
  "id": "albireo",
  "name": "Albireo",
  "alias": "Beta Cygni",
  "con": "Łabędź",
  "ra": 292.68,
  "dec": 27.96,
  "mag": 3.05
 },
 {
  "id": "gienah-cyg",
  "name": "Gienah",
  "alias": "Epsilon Cygni",
  "con": "Łabędź",
  "ra": 311.553,
  "dec": 33.97,
  "mag": 2.48
 },
 {
  "id": "delta-cyg",
  "name": "Delta Cygni",
  "alias": "Delta Cygni",
  "con": "Łabędź",
  "ra": 296.244,
  "dec": 45.131,
  "mag": 2.86
 },
 {
  "id": "altair",
  "name": "Altair",
  "alias": "Alpha Aquilae",
  "con": "Orzeł",
  "ra": 297.696,
  "dec": 8.868,
  "mag": 0.76
 },
 {
  "id": "arcturus",
  "name": "Arktur",
  "alias": "Arcturus",
  "con": "Wolarz",
  "ra": 213.915,
  "dec": 19.182,
  "mag": -0.05
 },
 {
  "id": "dubhe",
  "name": "Dubhe",
  "alias": "Alpha Ursae Majoris",
  "con": "Wielka Niedźwiedzica",
  "ra": 165.932,
  "dec": 61.751,
  "mag": 1.81
 },
 {
  "id": "merak",
  "name": "Merak",
  "alias": "Beta Ursae Majoris",
  "con": "Wielka Niedźwiedzica",
  "ra": 165.46,
  "dec": 56.382,
  "mag": 2.34
 },
 {
  "id": "phecda",
  "name": "Phecda",
  "alias": "Gamma Ursae Majoris",
  "con": "Wielka Niedźwiedzica",
  "ra": 178.458,
  "dec": 53.695,
  "mag": 2.41
 },
 {
  "id": "megrez",
  "name": "Megrez",
  "alias": "Delta Ursae Majoris",
  "con": "Wielka Niedźwiedzica",
  "ra": 183.856,
  "dec": 57.033,
  "mag": 3.32
 },
 {
  "id": "alioth",
  "name": "Alioth",
  "alias": "Epsilon Ursae Majoris",
  "con": "Wielka Niedźwiedzica",
  "ra": 193.507,
  "dec": 55.96,
  "mag": 1.76
 },
 {
  "id": "mizar",
  "name": "Mizar",
  "alias": "Zeta Ursae Majoris",
  "con": "Wielka Niedźwiedzica",
  "ra": 200.981,
  "dec": 54.925,
  "mag": 2.23
 },
 {
  "id": "alkaid",
  "name": "Alkaid",
  "alias": "Eta Ursae Majoris",
  "con": "Wielka Niedźwiedzica",
  "ra": 206.885,
  "dec": 49.313,
  "mag": 1.85
 },
 {
  "id": "schedar",
  "name": "Schedar",
  "alias": "Alpha Cassiopeiae",
  "con": "Kasjopeja",
  "ra": 10.127,
  "dec": 56.537,
  "mag": 2.24
 },
 {
  "id": "caph",
  "name": "Caph",
  "alias": "Beta Cassiopeiae",
  "con": "Kasjopeja",
  "ra": 2.293,
  "dec": 59.15,
  "mag": 2.28
 },
 {
  "id": "gamma-cas",
  "name": "Gamma Cassiopeiae",
  "alias": "Navi",
  "con": "Kasjopeja",
  "ra": 14.177,
  "dec": 60.717,
  "mag": 2.15
 },
 {
  "id": "ruchbah",
  "name": "Ruchbah",
  "alias": "Delta Cassiopeiae",
  "con": "Kasjopeja",
  "ra": 21.453,
  "dec": 60.235,
  "mag": 2.66
 },
 {
  "id": "segin",
  "name": "Segin",
  "alias": "Epsilon Cassiopeiae",
  "con": "Kasjopeja",
  "ra": 28.599,
  "dec": 63.67,
  "mag": 3.35
 },
 {
  "id": "procyon",
  "name": "Procjon",
  "alias": "Procyon",
  "con": "Mały Pies",
  "ra": 114.825,
  "dec": 5.225,
  "mag": 0.4
 },
 {
  "id": "regulus",
  "name": "Regulus",
  "alias": "Alpha Leonis",
  "con": "Lew",
  "ra": 152.093,
  "dec": 11.967,
  "mag": 1.36
 },
 {
  "id": "spica",
  "name": "Spika",
  "alias": "Spica",
  "con": "Panna",
  "ra": 201.298,
  "dec": -11.161,
  "mag": 0.98
 },
 {
  "id": "antares",
  "name": "Antares",
  "alias": "Alpha Scorpii",
  "con": "Skorpion",
  "ra": 247.352,
  "dec": -26.432,
  "mag": 1.06
 },
 {
  "id": "pollux",
  "name": "Polluks",
  "alias": "Pollux",
  "con": "Bliźnięta",
  "ra": 116.329,
  "dec": 28.026,
  "mag": 1.16
 },
 {
  "id": "castor",
  "name": "Kastor",
  "alias": "Castor",
  "con": "Bliźnięta",
  "ra": 113.65,
  "dec": 31.888,
  "mag": 1.58
 },
 {
  "id": "fomalhaut",
  "name": "Fomalhaut",
  "alias": "Alpha Piscis Austrini",
  "con": "Ryba Południowa",
  "ra": 344.413,
  "dec": -29.622,
  "mag": 1.17
 },
 {
  "id": "kochab",
  "name": "Kochab",
  "alias": "Beta Ursae Minoris",
  "con": "Mała Niedźwiedzica",
  "ra": 222.677,
  "dec": 74.156,
  "mag": 2.07
 },
 {
  "id": "pherkad",
  "name": "Pherkad",
  "alias": "Gamma Ursae Minoris",
  "con": "Mała Niedźwiedzica",
  "ra": 230.182,
  "dec": 71.834,
  "mag": 3
 },
 {
  "id": "alpheratz",
  "name": "Alpheratz",
  "alias": "Alpha Andromedae",
  "con": "Andromeda",
  "ra": 2.097,
  "dec": 29.09,
  "mag": 2.07
 },
 {
  "id": "mirach",
  "name": "Mirach",
  "alias": "Beta Andromedae",
  "con": "Andromeda",
  "ra": 17.433,
  "dec": 35.621,
  "mag": 2.07
 },
 {
  "id": "almach",
  "name": "Almach",
  "alias": "Gamma Andromedae",
  "con": "Andromeda",
  "ra": 30.975,
  "dec": 42.33,
  "mag": 2.1
 },
 {
  "id": "algol",
  "name": "Algol",
  "alias": "Beta Persei",
  "con": "Perseusz",
  "ra": 47.042,
  "dec": 40.956,
  "mag": 2.09
 },
 {
  "id": "mirfak",
  "name": "Mirfak",
  "alias": "Alpha Persei",
  "con": "Perseusz",
  "ra": 51.081,
  "dec": 49.861,
  "mag": 1.79
 },
// Additional named targets from the same HYG v41 metadata, CC BY-SA 4.0.
{"id": "hip-30438", "name": "Canopus", "alias": "HIP 30438", "con": "Kil", "ra": 95.988, "dec": -52.696, "mag": -0.62, "pc": 94.7867, "spectrum": "F0Ib"},
{"id": "hip-71683", "name": "Alfa Centauri A", "alias": "Rigil Kentaurus Alpha Centauri A α Centauri A HIP 71683", "con": "Centaur", "ra": 219.911, "dec": -60.834, "mag": -0.01, "pc": 1.3248, "spectrum": "G2V"},
{"id": "hip-7588", "name": "Achernar", "alias": "HIP 7588", "con": "Erydan", "ra": 24.428, "dec": -57.237, "mag": 0.45, "pc": 42.7533, "spectrum": "B3Vp"},
{"id": "hip-68702", "name": "Hadar", "alias": "HIP 68702", "con": "Centaur", "ra": 210.956, "dec": -60.373, "mag": 0.61, "pc": 120.1923, "spectrum": "B1III"},
{"id": "hip-60718", "name": "Acrux", "alias": "HIP 60718", "con": "Krzyż Południa", "ra": 186.65, "dec": -63.099, "mag": 0.77, "pc": 98.7167, "spectrum": "B0.5IV"},
{"id": "hip-62434", "name": "Mimosa", "alias": "HIP 62434", "con": "Krzyż Południa", "ra": 191.93, "dec": -59.689, "mag": 1.25, "pc": 85.3971, "spectrum": "B0.5III"},
{"id": "hip-71681", "name": "Alfa Centauri B", "alias": "Toliman Alpha Centauri B α Centauri B HIP 71681", "con": "Centaur", "ra": 219.905, "dec": -60.838, "mag": 1.35, "pc": 1.3248, "spectrum": "K1V"},
{"id": "hip-33579", "name": "Adhara", "alias": "HIP 33579", "con": "Wielki Pies", "ra": 104.656, "dec": -28.972, "mag": 1.5, "pc": 124.2236, "spectrum": "B2II"},
{"id": "hip-61084", "name": "Gacrux", "alias": "HIP 61084", "con": "Krzyż Południa", "ra": 187.791, "dec": -57.113, "mag": 1.59, "pc": 27.1518, "spectrum": "M4III"},
{"id": "hip-85927", "name": "Shaula", "alias": "HIP 85927", "con": "Skorpion", "ra": 263.402, "dec": -37.104, "mag": 1.62, "pc": 175.1313, "spectrum": "B1.5IV+..."},
{"id": "hip-45238", "name": "Miaplacidus", "alias": "HIP 45238", "con": "Kil", "ra": 138.301, "dec": -69.717, "mag": 1.67, "pc": 34.6981, "spectrum": "A2IV"},
{"id": "hip-109268", "name": "Alnair", "alias": "HIP 109268", "con": "Żuraw", "ra": 332.058, "dec": -46.961, "mag": 1.73, "pc": 30.9693, "spectrum": "B7IV"},
{"id": "hip-90185", "name": "Kaus Australis", "alias": "HIP 90185", "con": "Strzelec", "ra": 276.043, "dec": -34.385, "mag": 1.79, "pc": 43.9367, "spectrum": "B9.5III"},
{"id": "hip-34444", "name": "Wezen", "alias": "HIP 34444", "con": "Wielki Pies", "ra": 107.098, "dec": -26.393, "mag": 1.83, "pc": 492.6108, "spectrum": "F8Ia"},
{"id": "hip-41037", "name": "Avior", "alias": "HIP 41037", "con": "Kil", "ra": 125.629, "dec": -59.509, "mag": 1.86, "pc": 185.5288, "spectrum": "K3III+B2V"},
{"id": "hip-86228", "name": "Sargas", "alias": "HIP 86228", "con": "Skorpion", "ra": 264.33, "dec": -42.998, "mag": 1.86, "pc": 92.081, "spectrum": "F1II"},
{"id": "hip-28360", "name": "Menkalinan", "alias": "HIP 28360", "con": "Woźnica", "ra": 89.882, "dec": 44.947, "mag": 1.9, "pc": 24.8694, "spectrum": "A2V"},
{"id": "hip-82273", "name": "Atria", "alias": "HIP 82273", "con": "Trójkąt Południowy", "ra": 252.166, "dec": -69.028, "mag": 1.91, "pc": 119.7605, "spectrum": "K2IIb-IIIa"},
{"id": "hip-42913", "name": "Alsephina", "alias": "HIP 42913", "con": "Żagiel", "ra": 131.176, "dec": -54.709, "mag": 1.93, "pc": 24.6975, "spectrum": "A1V"},
{"id": "hip-31681", "name": "Alhena", "alias": "HIP 31681", "con": "Bliźnięta", "ra": 99.428, "dec": 16.399, "mag": 1.93, "pc": 33.5121, "spectrum": "A0IV"},
{"id": "hip-100751", "name": "Peacock", "alias": "HIP 100751", "con": "Paw", "ra": 306.412, "dec": -56.735, "mag": 1.94, "pc": 54.8246, "spectrum": "B2IV"},
{"id": "hip-30324", "name": "Mirzam", "alias": "HIP 30324", "con": "Wielki Pies", "ra": 95.675, "dec": -17.956, "mag": 1.98, "pc": 151.0574, "spectrum": "B1II/III"},
{"id": "hip-46390", "name": "Alphard", "alias": "HIP 46390", "con": "Hydra", "ra": 141.897, "dec": -8.659, "mag": 1.99, "pc": 55.2792, "spectrum": "K3III"},
{"id": "hip-9884", "name": "Hamal", "alias": "HIP 9884", "con": "Baran", "ra": 31.793, "dec": 23.462, "mag": 2.01, "pc": 20.1776, "spectrum": "K2III"},
{"id": "hip-50583", "name": "Algieba", "alias": "HIP 50583", "con": "Lew", "ra": 154.993, "dec": 19.841, "mag": 2.01, "pc": 39.8883, "spectrum": "K0III"},
{"id": "hip-3419", "name": "Diphda", "alias": "HIP 3419", "con": "Wieloryb", "ra": 10.897, "dec": -17.987, "mag": 2.04, "pc": 29.5334, "spectrum": "K0III"},
{"id": "hip-92855", "name": "Nunki", "alias": "HIP 92855", "con": "Strzelec", "ra": 283.816, "dec": -26.297, "mag": 2.05, "pc": 69.8324, "spectrum": "B2.5V"},
{"id": "hip-68933", "name": "Menkent", "alias": "HIP 68933", "con": "Centaur", "ra": 211.671, "dec": -36.37, "mag": 2.06, "pc": 18.0343, "spectrum": "K0IIIb"},
{"id": "hip-112122", "name": "Tiaki", "alias": "HIP 112122", "con": "Żuraw", "ra": 340.667, "dec": -46.885, "mag": 2.07, "pc": 54.2594, "spectrum": "M5III"},
{"id": "hip-86032", "name": "Rasalhague", "alias": "HIP 86032", "con": "Wężownik", "ra": 263.734, "dec": 12.56, "mag": 2.08, "pc": 14.8965, "spectrum": "A5III"},
{"id": "hip-57632", "name": "Denebola", "alias": "HIP 57632", "con": "Lew", "ra": 177.265, "dec": 14.572, "mag": 2.14, "pc": 10.9999, "spectrum": "A3Vvar"},
{"id": "hip-45556", "name": "Aspidiske", "alias": "HIP 45556", "con": "Kil", "ra": 139.273, "dec": -59.275, "mag": 2.21, "pc": 234.7418, "spectrum": "A8Ib"},
{"id": "hip-39429", "name": "Naos", "alias": "HIP 39429", "con": "Rufa", "ra": 120.896, "dec": -40.003, "mag": 2.21, "pc": 332.2259, "spectrum": "O5IAf"},
{"id": "hip-76267", "name": "Alphecca", "alias": "HIP 76267", "con": "Korona Północna", "ra": 233.672, "dec": 26.715, "mag": 2.22, "pc": 23.0097, "spectrum": "A0V"},
{"id": "hip-44816", "name": "Suhail", "alias": "HIP 44816", "con": "Żagiel", "ra": 136.999, "dec": -43.433, "mag": 2.23, "pc": 166.9449, "spectrum": "K4Ib-II"},
{"id": "hip-87833", "name": "Eltanin", "alias": "HIP 87833", "con": "Smok", "ra": 269.152, "dec": 51.489, "mag": 2.24, "pc": 47.3037, "spectrum": "K5III"},
{"id": "hip-78401", "name": "Dschubba", "alias": "HIP 78401", "con": "Skorpion", "ra": 240.083, "dec": -22.622, "mag": 2.29, "pc": 150.6024, "spectrum": "B0.2IV"},
{"id": "hip-82396", "name": "Larawag", "alias": "HIP 82396", "con": "Skorpion", "ra": 252.541, "dec": -34.293, "mag": 2.29, "pc": 19.5351, "spectrum": "K2IIIb"},
{"id": "hip-72105", "name": "Izar", "alias": "HIP 72105", "con": "Wolarz", "ra": 221.247, "dec": 27.074, "mag": 2.35, "pc": 62.1118, "spectrum": "A0"},
{"id": "hip-107315", "name": "Enif", "alias": "HIP 107315", "con": "Pegaz", "ra": 326.046, "dec": 9.875, "mag": 2.38, "pc": 211.4165, "spectrum": "K2Ibvar"},
{"id": "hip-2081", "name": "Ankaa", "alias": "HIP 2081", "con": "Feniks", "ra": 6.571, "dec": -42.306, "mag": 2.4, "pc": 25.974, "spectrum": "K0III..."},
{"id": "hip-84012", "name": "Sabik", "alias": "HIP 84012", "con": "Wężownik", "ra": 257.595, "dec": -15.725, "mag": 2.43, "pc": 27.0929, "spectrum": "A2.5Va"},
{"id": "hip-113881", "name": "Scheat", "alias": "HIP 113881", "con": "Pegaz", "ra": 345.944, "dec": 28.083, "mag": 2.44, "pc": 60.0962, "spectrum": "M2II-IIIvar"},
{"id": "hip-35904", "name": "Aludra", "alias": "HIP 35904", "con": "Wielki Pies", "ra": 111.024, "dec": -29.303, "mag": 2.45, "pc": 609.7561, "spectrum": "B5Ia"},
{"id": "hip-105199", "name": "Alderamin", "alias": "HIP 105199", "con": "Cefeusz", "ra": 319.644, "dec": 62.586, "mag": 2.45, "pc": 15.0376, "spectrum": "A7IV-V"},
{"id": "hip-45941", "name": "Markeb", "alias": "HIP 45941", "con": "Żagiel", "ra": 140.528, "dec": -55.011, "mag": 2.47, "pc": 175.4386, "spectrum": "B2IV"},
{"id": "hip-113963", "name": "Markab", "alias": "HIP 113963", "con": "Pegaz", "ra": 346.19, "dec": 15.205, "mag": 2.49, "pc": 40.8831, "spectrum": "B9.5III"},
{"id": "hip-14135", "name": "Menkar", "alias": "HIP 14135", "con": "Wieloryb", "ra": 45.57, "dec": 4.09, "mag": 2.54, "pc": 76.3942, "spectrum": "M2III"},
{"id": "hip-78820", "name": "Acrab", "alias": "HIP 78820", "con": "Skorpion", "ra": 241.359, "dec": -19.805, "mag": 2.56, "pc": 123.9157, "spectrum": "B0.5V"},
{"id": "hip-54872", "name": "Zosma", "alias": "HIP 54872", "con": "Lew", "ra": 168.527, "dec": 20.524, "mag": 2.56, "pc": 17.9147, "spectrum": "A4V"},
{"id": "hip-25985", "name": "Arneb", "alias": "HIP 25985", "con": "Zając", "ra": 83.183, "dec": -17.822, "mag": 2.58, "pc": 680.2721, "spectrum": "F0Ib"},
{"id": "hip-93506", "name": "Ascella", "alias": "HIP 93506", "con": "Strzelec", "ra": 285.653, "dec": -29.88, "mag": 2.6, "pc": 27.0416, "spectrum": "A3IV"},
{"id": "hip-74785", "name": "Zubeneschamali", "alias": "HIP 74785", "con": "Waga", "ra": 229.252, "dec": -9.383, "mag": 2.61, "pc": 56.7537, "spectrum": "B8V"},
{"id": "hip-77070", "name": "Unukalhai", "alias": "HIP 77070", "con": "Wąż", "ra": 236.067, "dec": 6.426, "mag": 2.63, "pc": 22.6757, "spectrum": "K2III"},
{"id": "hip-8903", "name": "Sheratan", "alias": "HIP 8903", "con": "Baran", "ra": 28.66, "dec": 20.808, "mag": 2.64, "pc": 17.9856, "spectrum": "A5V..."},
{"id": "hip-26634", "name": "Phact", "alias": "HIP 26634", "con": "Gołąb", "ra": 84.912, "dec": -34.074, "mag": 2.65, "pc": 80.1282, "spectrum": "B7IV"},
{"id": "hip-28380", "name": "Mahasim", "alias": "HIP 28380", "con": "Woźnica", "ra": 89.93, "dec": 37.213, "mag": 2.65, "pc": 50.7614, "spectrum": "A0p Si"},
{"id": "hip-61359", "name": "Kraz", "alias": "HIP 61359", "con": "Kruk", "ra": 188.597, "dec": -23.397, "mag": 2.65, "pc": 44.6628, "spectrum": "G5II"},
{"id": "hip-67927", "name": "Muphrid", "alias": "HIP 67927", "con": "Wolarz", "ra": 208.671, "dec": 18.398, "mag": 2.68, "pc": 11.396, "spectrum": "G0IV"},
{"id": "hip-23015", "name": "Hassaleh", "alias": "HIP 23015", "con": "Woźnica", "ra": 74.248, "dec": 33.166, "mag": 2.69, "pc": 151.2859, "spectrum": "K3IIvar"},
{"id": "hip-85696", "name": "Lesath", "alias": "HIP 85696", "con": "Skorpion", "ra": 262.691, "dec": -37.296, "mag": 2.7, "pc": 176.6784, "spectrum": "B2IV"},
{"id": "hip-97278", "name": "Tarazed", "alias": "HIP 97278", "con": "Orzeł", "ra": 296.565, "dec": 10.613, "mag": 2.72, "pc": 121.0654, "spectrum": "K3II"},
{"id": "hip-89931", "name": "Kaus Media", "alias": "HIP 89931", "con": "Strzelec", "ra": 275.249, "dec": -29.828, "mag": 2.72, "pc": 106.6098, "spectrum": "K3III"},
{"id": "hip-79593", "name": "Yed Prior", "alias": "HIP 79593", "con": "Wężownik", "ra": 243.586, "dec": -3.694, "mag": 2.73, "pc": 52.4659, "spectrum": "M1III"},
{"id": "hip-80331", "name": "Athebyne", "alias": "HIP 80331", "con": "Smok", "ra": 245.998, "dec": 61.514, "mag": 2.73, "pc": 28.2326, "spectrum": "G8III"},
{"id": "hip-61941", "name": "Porrima", "alias": "HIP 61941", "con": "Panna", "ra": 190.415, "dec": -1.449, "mag": 2.74, "pc": 11.685, "spectrum": "F0V+..."},
{"id": "hip-26241", "name": "Hatysa", "alias": "HIP 26241", "con": "Orion", "ra": 83.858, "dec": -5.91, "mag": 2.75, "pc": 714.2857, "spectrum": "O9III"},
{"id": "hip-72622", "name": "Zubenelgenubi", "alias": "HIP 72622", "con": "Waga", "ra": 222.72, "dec": -16.042, "mag": 2.75, "pc": 23.2396, "spectrum": "A3IV"},
{"id": "hip-86742", "name": "Cebalrai", "alias": "HIP 86742", "con": "Wężownik", "ra": 265.868, "dec": 4.567, "mag": 2.76, "pc": 25.0941, "spectrum": "K2III"},
{"id": "hip-23875", "name": "Cursa", "alias": "HIP 23875", "con": "Erydan", "ra": 76.962, "dec": -5.086, "mag": 2.78, "pc": 27.3973, "spectrum": "A3IIIvar"},
{"id": "hip-84345", "name": "Rasalgethi", "alias": "HIP 84345", "con": "Herkules", "ra": 258.662, "dec": 14.39, "mag": 2.78, "pc": 110.2536, "spectrum": "M5IIvar"},
{"id": "hip-80816", "name": "Kornephoros", "alias": "HIP 80816", "con": "Herkules", "ra": 247.555, "dec": 21.49, "mag": 2.78, "pc": 42.6621, "spectrum": "G8III"},
{"id": "hip-85670", "name": "Rastaban", "alias": "HIP 85670", "con": "Smok", "ra": 262.608, "dec": 52.301, "mag": 2.79, "pc": 116.5501, "spectrum": "G2II"},
{"id": "hip-59747", "name": "Imai", "alias": "HIP 59747", "con": "Krzyż Południa", "ra": 183.786, "dec": -58.749, "mag": 2.79, "pc": 105.8201, "spectrum": "B2IV"},
{"id": "hip-25606", "name": "Nihal", "alias": "HIP 25606", "con": "Zając", "ra": 82.061, "dec": -20.759, "mag": 2.81, "pc": 49.1642, "spectrum": "G5II"},
{"id": "hip-90496", "name": "Kaus Borealis", "alias": "HIP 90496", "con": "Strzelec", "ra": 276.993, "dec": -25.422, "mag": 2.82, "pc": 23.9693, "spectrum": "K1IIIb"},
{"id": "hip-81266", "name": "Paikauhale", "alias": "HIP 81266", "con": "Skorpion", "ra": 248.971, "dec": -28.216, "mag": 2.82, "pc": 145.3488, "spectrum": "B0V"},
{"id": "hip-39757", "name": "Tureis", "alias": "HIP 39757", "con": "Rufa", "ra": 121.886, "dec": -24.304, "mag": 2.83, "pc": 19.4818, "spectrum": "F2mF5IIp"},
{"id": "hip-1067", "name": "Algenib", "alias": "HIP 1067", "con": "Pegaz", "ra": 3.309, "dec": 15.184, "mag": 2.83, "pc": 120.048, "spectrum": "B2IV"},
{"id": "hip-17702", "name": "Alcyone", "alias": "HIP 17702", "con": "Byk", "ra": 56.871, "dec": 24.105, "mag": 2.85, "pc": 123.6094, "spectrum": "B7III"},
...extras,
];
export const STAR_BY_ID=new Map(NAMED_STARS.map(s=>[s.id,s]));
// Original simplified WSS line figures; not official IAU boundaries.
export const FIGURES:readonly {name:string;paths:readonly (readonly string[])[]}[]=[
 {name:"Orion",paths:[["betelgeza","bellatrix","mintaka","alnilam","alnitak","betelgeza"],["mintaka","rigel","saiph","alnitak"]]},
 {name:"Wielki Wóz",paths:[["dubhe","merak","phecda","megrez","dubhe"],["megrez","alioth","mizar","alkaid"]]},
 {name:"Kasjopeja",paths:[["caph","schedar","gamma-cas","ruchbah","segin"]]},
 {name:"Łabędź",paths:[["deneb","sadr","albireo"],["delta-cyg","sadr","gienah-cyg"]]},
 {name:"Andromeda",paths:[["alpheratz","mirach","almach"]]},
 {name:"Trójkąt Letni",paths:[["vega","deneb","altair","vega"]]}
];
