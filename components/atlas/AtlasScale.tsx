"use client";
import {useState} from "react";
import css from "./AtlasExperience.module.css";
const refs=[{name:"Ziemia",r:6371},{name:"Księżyc",r:1737.4},{name:"Merkury",r:2439.4},{name:"Wenus",r:6051.8},{name:"Mars",r:3389.5},{name:"Jowisz",r:69911},{name:"Saturn",r:58232},{name:"Uran",r:25362},{name:"Neptun",r:24622},{name:"Słońce",r:695700}];
const fmt=(n:number)=>n.toLocaleString("pl-PL",{maximumFractionDigits:2});
const sizeText=(n:number)=>n>=100?fmt(n/100)+" m":n<1?fmt(n*10)+" mm":fmt(n)+" cm";
export default function AtlasScale({name,radius}:{name:string;radius:number}) {
 const options=refs.filter(r=>r.name!==name);
 const [refName,setRefName]=useState(options[0].name);
 const [modelSize,setModelSize]=useState(2);
 const ref=options.find(r=>r.name===refName)??options[0];
 const ratio=radius/ref.r, max=Math.max(1,ratio);
 return <section className={css.scale} aria-label="Interaktywne porównanie średnic"><div><p className={css.kicker}>Zrozum skalę</p><h2>Jak duży jest {name}?</h2><p>Wybierz obiekt odniesienia. Zmieniaj rozmiar jego modelu, aby zobaczyć, jak duży byłby {name} w tej samej skali.</p>
 <label>Porównaj z<select value={ref.name} onChange={e=>setRefName(e.target.value)}>{options.map(r=><option key={r.name}>{r.name}</option>)}</select></label>
 <label>Średnica modelu ({ref.name}): <strong>{modelSize} cm</strong><input type="range" min="1" max="20" value={modelSize} onChange={e=>setModelSize(Number(e.target.value))}/></label>
 <p aria-live="polite">{name}: <strong>{sizeText(modelSize*ratio)}</strong></p><p>{ratio>=1?`Średnica ${fmt(ratio)} razy większa (stosunek średnic ${fmt(ratio)} : 1).`:`Średnica stanowi ${fmt(ratio*100)}% średnicy obiektu odniesienia.`}</p>
 <small>Modele pokazują proporcje średnic, nie rzeczywiste odległości ani pierścienie. <a href="https://ssd.jpl.nasa.gov/planets/phys_par.html">Dane JPL</a>.</small></div>
 <div className={css.scaleVisual}><div><i style={{width:100/max+"%"}}/><span>{ref.name}</span><small>{fmt(ref.r*2)} km</small></div><div><i style={{width:100*ratio/max+"%"}}/><span>{name}</span><small>{fmt(radius*2)} km</small></div></div></section>;
}