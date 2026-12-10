"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import css from "./AtlasExperience.module.css";
import s from "./AtlasObservation.module.css";
const cities=[{name:"Gdańsk",lat:54.352,lon:18.6466},{name:"Warszawa",lat:52.2297,lon:21.0122},{name:"Kraków",lat:50.0647,lon:19.945},{name:"Wrocław",lat:51.1079,lon:17.0385},{name:"Poznań",lat:52.4064,lon:16.9252},{name:"Szczecin",lat:53.4285,lon:14.5528}];
const rad=Math.PI/180;
function horizontal(date:Date,lat:number,lon:number){
 const jd=date.getTime()/86400000+2440587.5,d=jd-2451545,t=d/36525;
 const h=((280.46061837+360.98564736629*d+0.000387933*t*t-t*t*t/38710000+lon-10.6847083)%360)*rad;
 const dec=41.26875*rad,p=lat*rad;
 const altitude=Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(h))/rad;
 const azimuth=(Math.atan2(-Math.sin(h)*Math.cos(dec),Math.sin(dec)*Math.cos(p)-Math.cos(dec)*Math.sin(p)*Math.cos(h))/rad+360)%360;
 return {altitude,azimuth};
}
export default function AtlasObservation(){
 const [city,setCity]=useState(cities[0]);const [now,setNow]=useState<Date|null>(null);
 const [geoError,setGeoError]=useState("");const [custom,setCustom]=useState(false);
 const [open,setOpen]=useState(false);
 useEffect(()=>{const update=()=>setNow(new Date());update();const timer=setInterval(update,60000);return()=>clearInterval(timer);},[]);
 const pos=now?horizontal(now,city.lat,city.lon):null;
 const direction=pos?["N","NE","E","SE","S","SW","W","NW"][Math.round(pos.azimuth/45)%8]:"—";
 const locate=()=>{setGeoError("");if(!navigator.geolocation){setGeoError("Przeglądarka nie obsługuje lokalizacji.");return;}navigator.geolocation.getCurrentPosition(p=>{setCity({name:"Moja lokalizacja",lat:p.coords.latitude,lon:p.coords.longitude});setCustom(true)},()=>setGeoError("Nie udało się odczytać lokalizacji. Wybierz miasto."),{timeout:10000,maximumAge:600000});};
 return <section id="obserwacja" className={css.section}>
 <p className={css.kicker}>Atlas obserwacyjny / M31</p>
 <h2>Odnajdź Andromedę</h2>
 <p className={s.intro}>Położenie galaktyki na rzeczywistym obrazie nieba. Zmień skalę, porównaj pasma i sprawdź, gdzie skierować wzrok.</p>
 <div className={s.layout}>
 <div className={s.map}>
 {open?<iframe title="Interaktywna mapa Andromedy — Aladin Lite" src="/atlas-sky-m31.html" className={s.frame} allowFullScreen/>:
 <div className={s.poster}><img src="https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=CDS%2FP%2FDSS2%2Fcolor&width=1000&height=700&fov=5&projection=TAN&coordsys=icrs&ra=10.6847083&dec=41.26875&format=jpg" alt="Cyfrowy przegląd nieba w okolicy M31" loading="lazy"/><div><span>M31 · NGC 224</span><button type="button" onClick={()=>setOpen(true)}>Uruchom mapę nieba <ArrowUpRight size={17}/></button><small>Aladin Lite / CDS</small></div></div>}
 <div className={s.mapFoot}><span>ICRS / J2000 · pole 5° przy uruchomieniu</span><a href="https://aladin.cds.unistra.fr/AladinLite/?target=M31&fov=5&survey=P%2FDSS2%2Fcolor" target="_blank" rel="noreferrer">Otwórz w Aladin <ArrowUpRight size={13}/></a></div>
 </div>
 <aside className={s.details}>
 <p className={s.overline}>Współrzędne równikowe</p>
 <dl className={s.coords}><div><dt>Rektascensja</dt><dd>00h 42m 44,3s</dd></div><div><dt>Deklinacja</dt><dd>+41° 16′ 07,5″</dd></div><div><dt>Gwiazdozbiór</dt><dd>Andromeda</dd></div><div><dt>Jasność całkowita</dt><dd>3,4 mag</dd></div></dl>
 <div className={s.rule}/>
 <p className={s.overline}><MapPin size={14}/> Obserwacja z Ziemi</p>
 <label className={s.label} htmlFor="atlas-city">Miejsce obserwacji</label>
 <div className={s.city}><select id="atlas-city" value={city.name} onChange={e=>{const c=cities.find(c=>c.name===e.target.value);if(c){setCity(c);setCustom(false)}}}>{cities.map(c=><option key={c.name}>{c.name}</option>)}{custom&&<option>Moja lokalizacja</option>}</select><button type="button" onClick={locate} aria-label="Użyj mojej lokalizacji"><MapPin size={17}/></button></div>
 {geoError&&<p className={s.note} role="status">{geoError}</p>}
 <div className={s.live}><div><small>Wysokość teraz</small><strong>{pos?pos.altitude.toFixed(1).replace(".",",")+"°":"—"}</strong></div><div><small>Azymut</small><strong>{pos?Math.round(pos.azimuth)+"° "+direction:"—"}</strong></div></div>
 <p className={s.status}>{pos?pos.altitude>=0?"Nad horyzontem geometrycznym":"Pod horyzontem geometrycznym":"Obliczanie położenia…"}</p>
 <p className={s.note}>Pozycja orientacyjna, bez refrakcji. Nad horyzontem nie oznacza widoczności — uwzględnij porę dnia, pogodę i jasność nieba.</p>
 <div className={s.rule}/>
 <p className={s.overline}>Jak obserwować</p><p className={s.tip}>Pod ciemnym niebem dostrzegalna gołym okiem. Lornetka 7×50 lub 10×50 dobrze pokazuje rozległą poświatę galaktyki. Najdogodniejszy sezon w Polsce: jesień.</p>
 </aside></div>
 <p className={s.source}>Dane: <a href="https://simbad.cds.unistra.fr/simbad/sim-id?Ident=M31" target="_blank" rel="noreferrer">SIMBAD / CDS</a> · <a href="https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/" target="_blank" rel="noreferrer">NASA</a> · <a href="https://gaia.aip.de/metadata/gaiadr4/" target="_blank" rel="noreferrer">Gaia DR4 / ESA, DPAC</a>. Warstwa Gaia oznacza źródła katalogowe na linii widzenia, nie potwierdzone gwiazdy Andromedy.</p>
 </section>;
}
