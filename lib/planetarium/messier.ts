// d3-celestial, Olaf Frohn, BSD-3-Clause; commit 7e720a3de062059d4c5400a379146a601d9010e0.
// Photo target RA/Dec from OpenNGC (Mattia Verga, CC BY-SA 4.0, snapshot and changes in public/planetarium/CREDITS.txt).
// J2000 degrees. Approximate integrated magnitude and size (arcmin).
import type {SkyCatalogue,FixedSkyObject} from "@/lib/astronomy/sky-types";
import {eqVector} from "./geometry";
export type MessierRecord={n:number;name:string;aliases:string;ra:number;dec:number;mag:number|null;dim:string;type:string};
export const MESSIER:readonly MessierRecord[]=[
{"n":1,"name":"Mgławica Kraba","aliases":"NGC 1952 · Crab Nebula","ra":83.6332083,"dec":22.0144722,"mag":8.4,"dim":"6x4","type":"snr"},
{"n":2,"name":"Messier 2","aliases":"NGC 7089","ra":323.375,"dec":-0.8167,"mag":6.5,"dim":"13","type":"gc"},
{"n":3,"name":"Messier 3","aliases":"NGC 5272","ra":205.55,"dec":28.3833,"mag":6.4,"dim":"16","type":"gc"},
{"n":4,"name":"Messier 4","aliases":"NGC 6121","ra":245.8975,"dec":-26.5255278,"mag":5.9,"dim":"26","type":"gc"},
{"n":5,"name":"Messier 5","aliases":"NGC 5904","ra":229.640625,"dec":2.0826944,"mag":5.8,"dim":"17","type":"gc"},
{"n":6,"name":"Messier 6","aliases":"NGC 6405 · Butterfly Cluster","ra":265.0249,"dec":-32.2167,"mag":4.2,"dim":"15","type":"oc"},
{"n":7,"name":"Messier 7","aliases":"NGC 6475 · Ptolemy´s Cluster","ra":268.475,"dec":-34.8167,"mag":3.3,"dim":"80","type":"oc"},
{"n":8,"name":"Mgławica Laguna","aliases":"NGC 6523 · Lagoon Nebula","ra":270.9219583,"dec":-24.3801667,"mag":5.8,"dim":"90x40","type":"sfr"},
{"n":9,"name":"Messier 9","aliases":"NGC 6333","ra":259.7990833,"dec":-18.51625,"mag":7.9,"dim":"9","type":"gc"},
{"n":10,"name":"Messier 10","aliases":"NGC 6254","ra":254.2874583,"dec":-4.0993333,"mag":6.6,"dim":"15","type":"gc"},
{"n":11,"name":"Messier 11","aliases":"NGC 6705 · Wild Duck Cluster","ra":282.775,"dec":-6.2667,"mag":5.8,"dim":"14","type":"oc"},
{"n":12,"name":"Messier 12","aliases":"NGC 6218","ra":251.8105,"dec":-1.9478333,"mag":6.6,"dim":"14","type":"gc"},
{"n":13,"name":"Wielka Gromada w Herkulesie","aliases":"NGC 6205 · Great Hercules Cluster","ra":250.4234583,"dec":36.4613056,"mag":5.9,"dim":"17","type":"gc"},
{"n":14,"name":"Messier 14","aliases":"NGC 6402","ra":264.4001,"dec":-3.25,"mag":7.6,"dim":"12","type":"gc"},
{"n":15,"name":"Gromada w Pegazie","aliases":"Messier 15 · NGC 7078","ra":322.49325,"dec":12.1668333,"mag":6.4,"dim":"12","type":"gc"},
{"n":16,"name":"Mgławica Orzeł","aliases":"NGC 6611 · Eagle Nebula","ra":274.7007083,"dec":-13.8072222,"mag":6,"dim":"7","type":"sfr"},
{"n":17,"name":"Mgławica Omega","aliases":"NGC 6618 · Omega Nebula","ra":275.1962917,"dec":-16.1715278,"mag":7,"dim":"46x37","type":"sfr"},
{"n":18,"name":"Messier 18","aliases":"NGC 6613","ra":274.9751,"dec":-17.1333,"mag":6.9,"dim":"9","type":"oc"},
{"n":19,"name":"Messier 19","aliases":"NGC 6273","ra":255.65,"dec":-26.2667,"mag":7.2,"dim":"14","type":"gc"},
{"n":20,"name":"Mgławica Trójlistna Koniczyna","aliases":"NGC 6514 · Trifid Nebula","ra":270.6754583,"dec":-22.9718889,"mag":8.5,"dim":"29x27","type":"sfr"},
{"n":21,"name":"Messier 21","aliases":"NGC 6531","ra":271.1501,"dec":-22.5,"mag":5.9,"dim":"13","type":"oc"},
{"n":22,"name":"Messier 22","aliases":"NGC 6656","ra":279.1008333,"dec":-23.9034167,"mag":5.1,"dim":"24","type":"gc"},
{"n":23,"name":"Messier 23","aliases":"NGC 6494","ra":269.2001,"dec":-19.0167,"mag":5.5,"dim":"27","type":"oc"},
{"n":24,"name":"Messier 24","aliases":"Milky Way patch","ra":274.225,"dec":-18.4833,"mag":4.5,"dim":"90","type":"pos"},
{"n":25,"name":"Messier 25","aliases":"IC 4725","ra":277.9,"dec":-19.25,"mag":4.6,"dim":"32","type":"oc"},
{"n":26,"name":"Messier 26","aliases":"NGC 6694","ra":281.2999,"dec":-9.4,"mag":8,"dim":"15","type":"oc"},
{"n":27,"name":"Mgławica Hantle","aliases":"NGC 6853 · Dumbbell Nebula","ra":299.9015833,"dec":22.7210278,"mag":8.1,"dim":"8x4","type":"pn"},
{"n":28,"name":"Messier 28","aliases":"NGC 6626","ra":276.125,"dec":-24.8667,"mag":6.9,"dim":"11","type":"gc"},
{"n":29,"name":"Messier 29","aliases":"NGC 6913","ra":305.975,"dec":38.5333,"mag":6.6,"dim":"7","type":"oc"},
{"n":30,"name":"Messier 30","aliases":"NGC 7099","ra":325.0999,"dec":-23.1833,"mag":7.5,"dim":"11","type":"gc"},
{"n":31,"name":"Galaktyka Andromedy","aliases":"NGC 224 · Andromeda","ra":10.6847917,"dec":41.2690556,"mag":3.4,"dim":"190x60","type":"s"},
{"n":32,"name":"Messier 32","aliases":"NGC 221","ra":10.6751,"dec":40.8667,"mag":8.2,"dim":"9x7","type":"e"},
{"n":33,"name":"Galaktyka Trójkąta","aliases":"NGC 598 · Triangulum","ra":23.475,"dec":30.65,"mag":5.7,"dim":"71x42","type":"s"},
{"n":34,"name":"Messier 34","aliases":"NGC 1039","ra":40.5,"dec":42.7833,"mag":5.2,"dim":"35","type":"oc"},
{"n":35,"name":"Messier 35","aliases":"NGC 2168","ra":92.2249,"dec":24.3333,"mag":5.1,"dim":"28","type":"oc"},
{"n":36,"name":"Messier 36","aliases":"NGC 1960","ra":84.0251,"dec":34.1333,"mag":6,"dim":"12","type":"oc"},
{"n":37,"name":"Messier 37","aliases":"NGC 2099","ra":88.1,"dec":32.55,"mag":5.6,"dim":"24","type":"oc"},
{"n":38,"name":"Messier 38","aliases":"NGC 1912","ra":82.175,"dec":35.8333,"mag":6.4,"dim":"21","type":"oc"},
{"n":39,"name":"Messier 39","aliases":"NGC 7092","ra":323.0501,"dec":48.4333,"mag":4.6,"dim":"32","type":"oc"},
{"n":40,"name":"Messier 40","aliases":"WN 4","ra":185.5999,"dec":58.0833,"mag":8,"dim":"","type":"pos"},
{"n":41,"name":"Messier 41","aliases":"NGC 2287","ra":101.75,"dec":-20.7333,"mag":4.5,"dim":"38","type":"oc"},
{"n":42,"name":"Wielka Mgławica w Orionie","aliases":"NGC 1976 · Orion Nebula","ra":83.8186667,"dec":-5.3896667,"mag":4,"dim":"66x60","type":"sfr"},
{"n":43,"name":"Mgławica de Mairana","aliases":"NGC 1982 · Messier 43 · De Mairan","ra":83.8791666667,"dec":-5.27,"mag":9,"dim":"20x15","type":"sfr"},
{"n":44,"name":"Żłóbek","aliases":"NGC 2632 · Praesepe","ra":130.025,"dec":19.9833,"mag":3.1,"dim":"95","type":"oc"},
{"n":45,"name":"Plejady","aliases":"Pleiades","ra":56.75,"dec":24.1167,"mag":1.2,"dim":"110","type":"oc"},
{"n":46,"name":"Messier 46","aliases":"NGC 2437","ra":115.4501,"dec":-14.8167,"mag":6.1,"dim":"27","type":"oc"},
{"n":47,"name":"Messier 47","aliases":"NGC 2422","ra":114.15,"dec":-14.5,"mag":4.4,"dim":"30","type":"oc"},
{"n":48,"name":"Messier 48","aliases":"NGC 2548","ra":123.45,"dec":-5.8,"mag":5.8,"dim":"54","type":"oc"},
{"n":49,"name":"Messier 49","aliases":"NGC 4472","ra":187.4501,"dec":8,"mag":8.4,"dim":"10x8","type":"e"},
{"n":50,"name":"Messier 50","aliases":"NGC 2323","ra":105.8,"dec":-8.3333,"mag":5.9,"dim":"16","type":"oc"},
{"n":51,"name":"Galaktyka Wir","aliases":"NGC 5194/5 · Whirlpool","ra":202.469625,"dec":47.1951667,"mag":8.1,"dim":"11x8","type":"s"},
{"n":52,"name":"Messier 52","aliases":"NGC 7654","ra":351.05,"dec":61.5833,"mag":6.9,"dim":"13","type":"oc"},
{"n":53,"name":"Messier 53","aliases":"NGC 5024","ra":198.230125,"dec":18.1691111,"mag":7.7,"dim":"13","type":"gc"},
{"n":54,"name":"Messier 54","aliases":"NGC 6715","ra":283.7749,"dec":-30.4833,"mag":7.7,"dim":"9","type":"gc"},
{"n":55,"name":"Messier 55","aliases":"NGC 6809","ra":295,"dec":-30.9667,"mag":7,"dim":"19","type":"gc"},
{"n":56,"name":"Messier 56","aliases":"NGC 6779","ra":289.15,"dec":30.1833,"mag":8.2,"dim":"7","type":"gc"},
{"n":57,"name":"Mgławica Pierścień","aliases":"NGC 6720 · Ring Nebula","ra":283.395875,"dec":33.0285833,"mag":9,"dim":"1","type":"pn"},
{"n":58,"name":"Messier 58","aliases":"NGC 4579","ra":189.425,"dec":11.8167,"mag":9.8,"dim":"6x5","type":"s"},
{"n":59,"name":"Messier 59","aliases":"NGC 4621","ra":190.5093333,"dec":11.6470278,"mag":9.8,"dim":"5x4","type":"e"},
{"n":60,"name":"Messier 60","aliases":"NGC 4649","ra":190.925,"dec":11.55,"mag":8.8,"dim":"7x6","type":"e"},
{"n":61,"name":"Messier 61","aliases":"NGC 4303","ra":185.47875,"dec":4.4736389,"mag":9.7,"dim":"7x6","type":"s"},
{"n":62,"name":"Messier 62","aliases":"NGC 6266","ra":255.3,"dec":-30.1167,"mag":6.6,"dim":"14","type":"gc"},
{"n":63,"name":"Galaktyka Słonecznik","aliases":"NGC 5055 · Sunflower Galaxy","ra":198.9555417,"dec":42.0292778,"mag":8.6,"dim":"13x7","type":"s"},
{"n":64,"name":"Galaktyka Czarne Oko","aliases":"NGC 4826 · Blackeye Galaxy","ra":194.1818333,"dec":21.6829722,"mag":8.5,"dim":"10x5","type":"s"},
{"n":65,"name":"Galaktyka NGC 3623","aliases":"Messier 65 · NGC 3623","ra":169.733,"dec":13.0923611,"mag":9.3,"dim":"10x3","type":"s"},
{"n":66,"name":"Galaktyka NGC 3627","aliases":"Messier 66 · NGC 3627","ra":170.0623333,"dec":12.9915278,"mag":9,"dim":"9x4","type":"s"},
{"n":67,"name":"Messier 67","aliases":"NGC 2682","ra":132.6,"dec":11.8167,"mag":6.9,"dim":"30","type":"oc"},
{"n":68,"name":"Messier 68","aliases":"NGC 4590","ra":189.8749,"dec":-26.75,"mag":8.2,"dim":"12","type":"gc"},
{"n":69,"name":"Messier 69","aliases":"NGC 6637","ra":277.85,"dec":-32.35,"mag":7.7,"dim":"7","type":"gc"},
{"n":70,"name":"Messier 70","aliases":"NGC 6681","ra":280.8,"dec":-32.3,"mag":8.1,"dim":"8","type":"gc"},
{"n":71,"name":"Messier 71","aliases":"NGC 6838","ra":298.4501,"dec":18.7833,"mag":8.3,"dim":"7","type":"gc"},
{"n":72,"name":"Messier 72","aliases":"NGC 6981","ra":313.3662917,"dec":-12.5370556,"mag":9.4,"dim":"6","type":"gc"},
{"n":73,"name":"Messier 73","aliases":"NGC 6994 · 4 Star asterism","ra":314.7251,"dec":-12.6333,"mag":10,"dim":"","type":"pos"},
{"n":74,"name":"Galaktyka Widmo","aliases":"Messier 74 · NGC 628","ra":24.1739583,"dec":15.7836667,"mag":9.2,"dim":"11x10","type":"s"},
{"n":75,"name":"Messier 75","aliases":"NGC 6864","ra":301.525,"dec":-21.9167,"mag":8.6,"dim":"6","type":"gc"},
{"n":76,"name":"Mgławica Małe Hantle","aliases":"Messier 76 · NGC 650/1 · Little Dumbbell Nebula","ra":25.5820417,"dec":51.5754722,"mag":11.5,"dim":"2x1","type":"pn"},
{"n":77,"name":"Galaktyka Cetus A","aliases":"Messier 77 · NGC 1068 · Cetus A","ra":40.669625,"dec":-0.0132778,"mag":8.8,"dim":"7x6","type":"s"},
{"n":78,"name":"Mgławica refleksyjna","aliases":"Messier 78 · NGC 2068","ra":86.6909167,"dec":0.0793056,"mag":8,"dim":"8x6","type":"rn"},
{"n":79,"name":"Messier 79","aliases":"NGC 1904","ra":81.044125,"dec":-24.5242222,"mag":8,"dim":"9","type":"gc"},
{"n":80,"name":"Messier 80","aliases":"NGC 6093","ra":244.2499,"dec":-22.9833,"mag":7.2,"dim":"9","type":"gc"},
{"n":81,"name":"Galaktyka Bodego","aliases":"NGC 3031 · Bode´s Galaxy","ra":148.8882083,"dec":69.0653056,"mag":6.8,"dim":"27x14","type":"s"},
{"n":82,"name":"Galaktyka Cygaro","aliases":"NGC 3034 · Cigar Galaxy","ra":148.9697083,"dec":69.6793889,"mag":8.4,"dim":"11x4","type":"i"},
{"n":83,"name":"Południowy Wiatraczek","aliases":"Messier 83 · NGC 5236 · Southern Pinwheel","ra":204.2539583,"dec":-29.8654167,"mag":7.6,"dim":"13x12","type":"s"},
{"n":84,"name":"Messier 84","aliases":"NGC 4374","ra":186.275,"dec":12.8833,"mag":9.3,"dim":"7x6","type":"e"},
{"n":85,"name":"Messier 85","aliases":"NGC 4382","ra":186.35,"dec":18.1833,"mag":9.2,"dim":"7x5","type":"e"},
{"n":86,"name":"Messier 86","aliases":"NGC 4406","ra":186.5501,"dec":12.95,"mag":9.2,"dim":"9x6","type":"e"},
{"n":87,"name":"Messier 87","aliases":"NGC 4486 · Virgo A","ra":187.7,"dec":12.4,"mag":8.6,"dim":"8x7","type":"e"},
{"n":88,"name":"Messier 88","aliases":"NGC 4501","ra":187.9999,"dec":14.4167,"mag":9.5,"dim":"7x4","type":"s"},
{"n":89,"name":"Messier 89","aliases":"NGC 4552","ra":188.915875,"dec":12.5563333,"mag":9.8,"dim":"5x5","type":"e"},
{"n":90,"name":"Messier 90","aliases":"NGC 4569","ra":189.2,"dec":13.1667,"mag":9.5,"dim":"10x5","type":"s"},
{"n":91,"name":"Messier 91","aliases":"NGC 4548","ra":188.85,"dec":14.5,"mag":10.2,"dim":"5x4","type":"s"},
{"n":92,"name":"Messier 92","aliases":"NGC 6341","ra":259.2802917,"dec":43.1365278,"mag":6.5,"dim":"11","type":"gc"},
{"n":93,"name":"Messier 93","aliases":"NGC 2447","ra":116.15,"dec":-23.8667,"mag":6.2,"dim":"22","type":"oc"},
{"n":94,"name":"Galaktyka NGC 4736","aliases":"Messier 94 · NGC 4736 · Cat’s Eye Galaxy","ra":192.7210833,"dec":41.1204444,"mag":8.1,"dim":"11x9","type":"s"},
{"n":95,"name":"Messier 95","aliases":"NGC 3351","ra":161,"dec":11.7,"mag":9.7,"dim":"3x3","type":"s"},
{"n":96,"name":"Messier 96","aliases":"NGC 3368","ra":161.6905833,"dec":11.8199444,"mag":9.2,"dim":"8x5","type":"s"},
{"n":97,"name":"Mgławica Sowa","aliases":"NGC 3587 · Owl Nebula","ra":168.7001,"dec":55.0167,"mag":11.2,"dim":"3","type":"pn"},
{"n":98,"name":"Messier 98","aliases":"NGC 4192","ra":183.45,"dec":14.9,"mag":10.1,"dim":"10x3","type":"s"},
{"n":99,"name":"Messier 99","aliases":"NGC 4254","ra":184.7,"dec":14.4167,"mag":9.8,"dim":"5x5","type":"s"},
{"n":100,"name":"Messier 100","aliases":"NGC 4321","ra":185.7284583,"dec":15.8218056,"mag":9.4,"dim":"7x6","type":"s"},
{"n":101,"name":"Galaktyka Wiatraczek","aliases":"NGC 5457 · Pinwheel","ra":210.80225,"dec":54.3489444,"mag":7.7,"dim":"29x27","type":"s"},
{"n":102,"name":"Galaktyka Wrzeciono","aliases":"Messier 102 · NGC 5866 · Spindle","ra":226.6229167,"dec":55.7632222,"mag":9.9,"dim":"5x2","type":"s"},
{"n":103,"name":"Messier 103","aliases":"NGC 581","ra":23.3,"dec":60.7,"mag":7.4,"dim":"6","type":"oc"},
{"n":104,"name":"Galaktyka Sombrero","aliases":"NGC 4594 · Sombrero","ra":189.997625,"dec":-11.6230556,"mag":8.3,"dim":"9x4","type":"s"},
{"n":105,"name":"Messier 105","aliases":"NGC 3379","ra":161.9501,"dec":12.5833,"mag":9.3,"dim":"5x5","type":"e"},
{"n":106,"name":"Galaktyka NGC 4258","aliases":"Messier 106 · NGC 4258","ra":184.7395833,"dec":47.3039722,"mag":8.3,"dim":"19x7","type":"s"},
{"n":107,"name":"Messier 107","aliases":"NGC 6171","ra":248.125,"dec":-13.05,"mag":8.1,"dim":"10","type":"gc"},
{"n":108,"name":"Messier 108","aliases":"NGC 3556","ra":167.8751,"dec":55.6667,"mag":10,"dim":"9x2","type":"s"},
{"n":109,"name":"Messier 109","aliases":"NGC 3992","ra":179.4,"dec":53.3833,"mag":9.8,"dim":"8x5","type":"s"},
{"n":110,"name":"Messier 110","aliases":"NGC 205","ra":10.1,"dec":41.6833,"mag":8,"dim":"22x11","type":"e"}
];
const normalize=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
import {OPTICAL_FIELDS} from "./optical-geometry";
const photographicIds=new Set(OPTICAL_FIELDS.filter(f=>/^m[0-9]+$/.test(f.id)).map(f=>Number(f.id.slice(1))));
const source="https://github.com/ofrohn/d3-celestial/blob/7e720a3de062059d4c5400a379146a601d9010e0/data/messier.json";
import type {OpticalField} from "./optical-geometry";
export function appendNgc(fixed:FixedSkyObject[],fields:readonly OpticalField[]){
 const ids=new Set(fixed.map(p=>p.slug));
 for(const f of fields){
  const t=f.target;
  if(!/^ngc[1-9][0-9]{0,4}$/.test(f.id)||ids.has(f.id)||!t||!Number.isFinite(t.ra)||!Number.isFinite(t.dec)||t.ra<0||t.ra>=360||Math.abs(t.dec)>90)continue;
  const slug=f.id,alias="NGC "+slug.slice(3);
  const existing=fixed.findIndex(p=>p.slug==="ngc-"+slug.slice(3));
  const entry:FixedSkyObject={slug,name:f.name,category:"deep",href:"",ra:t.ra,dec:t.dec,constellation:"",equipment:"telescope",note:"",aliases:alias,source:"https://github.com/mattiaverga/OpenNGC",angularSize:typeof t.size==="number"?String(t.size):undefined,magnitude:typeof t.mag==="number"?t.mag:undefined};
  if(existing<0)fixed.push(entry);
  else fixed[existing]={...entry,...fixed[existing],slug,aliases:alias};
  ids.add(slug);
 }
}
export function withMessierCatalogue(catalogue:SkyCatalogue):SkyCatalogue{
 const fixed:FixedSkyObject[]=[...catalogue.fixed];
 for(const r of MESSIER){
  const pos=eqVector(r.ra,r.dec);const near=fixed.findIndex(p=>{if(p.messier||/^user-[a-f0-9]{32}$/.test(p.slug))return false;const v=eqVector(p.ra,p.dec);const dot=v.reduce((sum,x,i)=>sum+x*pos[i],0);const label=normalize(p.slug+" "+p.name);const code=new RegExp("(?:^|[^a-z0-9])(?:m|messier)[ -]*"+r.n+"(?:[^0-9]|$)","i");return dot>Math.cos(.12*Math.PI/180)&&(code.test(label)||(r.name!==`Messier ${r.n}`&&label.includes(normalize(r.name))))});
  const meta={messier:r.n,aliases:r.aliases,angularSize:r.dim,magnitude:r.mag??undefined,...(photographicIds.has(r.n)?{ra:r.ra,dec:r.dec,source:"https://github.com/mattiaverga/OpenNGC/tree/4e2398a263de663d83f7b86be80c368c34335764"}:r.n===43?{ra:r.ra,dec:r.dec,source:"https://simbad.u-strasbg.fr/simbad/sim-id?Ident=M"+r.n}:{})};
  if(near>=0){const p=fixed[near];fixed[near]={...p,...meta,name:`M${r.n} · ${p.name}`};continue}
  fixed.push({slug:`wss-messier-${r.n}`,name:`M${r.n} · ${r.name}`,category:"deep",href:"",ra:r.ra,dec:r.dec,constellation:"",equipment:r.mag!==null&&r.mag<=5.5?"eye":r.mag!==null&&r.mag<=7.5?"binoculars":"telescope",note:"Jasność i rozmiar orientacyjne; widoczność zależy od jasności powierzchniowej i warunków.",source,...meta});
 }
 appendNgc(fixed,OPTICAL_FIELDS);
 return {...catalogue,fixed};
}
