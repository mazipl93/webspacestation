"use client";
import {useState} from "react";
import css from "./AtlasExperience.module.css";
export default function AtlasScale({name,radius}:{name:string;radius:number}) {
 const [earthSize,setEarthSize]=useState(2);const ratio=radius/6371,size=earthSize*ratio,max=Math.max(1,ratio);
 return <section className={css.scale}><div><p className={css.kicker}>Zrozum skalę</p><h2>Gdyby Ziemia była wielkości monety...</h2><p>Ustaw średnicę modelu Ziemi i porównaj ją z badanym obiektem.</p><label>Średnica Ziemi: {earthSize} cm<input type="range" min="1" max="10" value={earthSize} onChange={e=>setEarthSize(Number(e.target.value))}/></label><p>{name}: <strong>{(size>=100?size/100:size).toLocaleString("pl-PL",{maximumFractionDigits:2})} {size>=100?"m":"cm"}</strong></p><small>Porównanie średnich średnic, bez pierścieni.</small></div><div className={css.scaleVisual}><div><i style={{width:100/max+"%"}}/>Ziemia</div><div><i style={{width:100*ratio/max+"%"}}/>{name}</div></div></section>;
}