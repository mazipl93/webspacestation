// Approximate ICRS catalogue reference centres. FOV is an editorial framing choice, not object size.
export type SkyTarget={slug:string;id:string;ra:number;dec:number;fov:number;constellation:string;source:string};
const rows: [string,string,number,number,number,string][]=[
 [
  "m1",
  "M 1",
  83.633,
  22.015,
  0.4,
  "Byk"
 ],
 [
  "m2",
  "M 2",
  323.363,
  -0.823,
  0.6,
  "Wodnik"
 ],
 [
  "m3",
  "M 3",
  205.548,
  28.377,
  0.65,
  "Psy Gończe"
 ],
 [
  "m4",
  "M 4",
  245.897,
  -26.526,
  1.1,
  "Skorpion"
 ],
 [
  "m5",
  "M 5",
  229.638,
  2.081,
  0.7,
  "Wąż"
 ],
 [
  "m8",
  "M 8",
  270.925,
  -24.38,
  3,
  "Strzelec"
 ],
 [
  "m10",
  "M 10",
  254.287,
  -4.1,
  0.6,
  "Wężownik"
 ],
 [
  "m12",
  "M 12",
  251.809,
  -1.948,
  0.6,
  "Wężownik"
 ],
 [
  "m13",
  "M 13",
  250.423,
  36.461,
  0.7,
  "Herkules"
 ],
 [
  "m14",
  "M 14",
  264.4,
  -3.246,
  0.6,
  "Wężownik"
 ],
 [
  "m15",
  "M 15",
  322.493,
  12.167,
  0.6,
  "Pegaz"
 ],
 [
  "m16",
  "M 16",
  274.7,
  -13.817,
  1.4,
  "Wąż"
 ],
 [
  "m17",
  "M 17",
  275.108,
  -16.177,
  1.1,
  "Strzelec"
 ],
 [
  "m20",
  "M 20",
  270.596,
  -23.03,
  1.2,
  "Strzelec"
 ],
 [
  "m22",
  "M 22",
  279.1,
  -23.905,
  1.1,
  "Strzelec"
 ],
 [
  "m27",
  "M 27",
  299.902,
  22.721,
  0.5,
  "Lisek"
 ],
 [
  "m28",
  "M 28",
  276.137,
  -24.87,
  0.6,
  "Strzelec"
 ],
 [
  "m31",
  "M 31",
  10.6847,
  41.2688,
  5,
  "Andromeda"
 ],
 [
  "m33",
  "M 33",
  23.4621,
  30.6602,
  2.5,
  "Trójkąt"
 ],
 [
  "m42",
  "M 42",
  83.822,
  -5.391,
  2.5,
  "Orion"
 ],
 [
  "m45",
  "M 45",
  56.75,
  24.117,
  4,
  "Byk"
 ],
 [
  "m51",
  "M 51",
  202.47,
  47.195,
  0.6,
  "Psy Gończe"
 ],
 [
  "m57",
  "M 57",
  283.396,
  33.029,
  0.25,
  "Lutnia"
 ],
 [
  "m81",
  "M 81",
  148.888,
  69.065,
  1.2,
  "Wielka Niedźwiedzica"
 ],
 [
  "m82",
  "M 82",
  148.968,
  69.679,
  0.6,
  "Wielka Niedźwiedzica"
 ],
 [
  "m87",
  "M 87",
  187.706,
  12.391,
  0.5,
  "Panna"
 ],
 [
  "m104",
  "M 104",
  189.998,
  -11.623,
  0.6,
  "Panna"
 ],
 [
  "barnard-33",
  "Barnard 33",
  85.246,
  -2.458,
  0.7,
  "Orion"
 ],
 [
  "cassiopeia-a",
  "Cassiopeia A",
  350.85,
  58.815,
  0.45,
  "Kasjopeja"
 ],
 [
  "betelgeza",
  "Betelgeuse",
  88.793,
  7.407,
  2,
  "Orion"
 ],
 [
  "sagittarius-a",
  "Sagittarius A*",
  266.417,
  -29.008,
  1,
  "Strzelec"
 ],
 [
  "hcg-92",
  "HCG 92",
  338.99,
  33.96,
  0.5,
  "Pegaz"
 ],
 [
  "ngc-4038-4039",
  "Antennae",
  180.472,
  -18.877,
  0.5,
  "Kruk"
 ]
];
export const skyTargets: ReadonlyMap<string,SkyTarget>=new Map(rows.map(([slug,id,ra,dec,fov,constellation])=>[slug,{slug,id,ra,dec,fov,constellation,source:"https://simbad.cds.unistra.fr/simbad/sim-id?Ident="+encodeURIComponent(id)}]));
