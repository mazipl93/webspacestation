"use client";
import {useLayoutEffect,useRef,useState} from "react";
import {useObservatoryLocale} from "./ObservatoryLocale";
import css from "./SkyTour.module.css";

const key="wss.sky-tour.v1";
export function firstTour(){
  try {return localStorage.getItem(key)!=="done"&&!new URLSearchParams(location.search).has("target")} catch {return false}
}

export default function SkyTour({close,desktop,telescope}:{close:()=>void;desktop:boolean;telescope:boolean}){
 const {t}=useObservatoryLocale();
 const [index,setIndex]=useState(0);
 const ref=useRef<HTMLDialogElement>(null);
 const [rect,measure]=useState<DOMRect|null>(null);
 const steps=[
  ["",t("Rozejrzyj się po niebie","Look around the sky"),desktop?t("Przeciągnij mapę i użyj kółka myszy, by zmienić powiększenie.","Drag the sky and use the scroll wheel to zoom."):t("Przesuń palcem, żeby się rozejrzeć. Rozsuń dwa palce, by przybliżyć niebo. Zsuń je, by się oddalić.","Swipe to look around. Spread two fingers to zoom in or pinch to zoom out.")],
  ["site",t("Miejsce obserwacji","Observation site"),t("Dotknij nazwy miejsca, by zmienić lokalizację. Możesz wybrać miejscowość bez udostępniania GPS.","Tap the location to change it. You can pick a town without sharing your GPS location.")],
  ["time",t("Zaplanuj obserwację","Plan your observation"),t("Dotknij godziny, aby ustawić datę i czas. Wybierz „Teraz”, aby wrócić do bieżącego nieba.","Tap the clock to change the date and time. Choose Now to return to the current sky.")],
  ["search",t("Znajdź Saturna","Find Saturn"),t("Po zakończeniu przewodnika otwórz Szukaj, wpisz „Saturn” i dotknij wyniku. Mapa przeniesie Cię do planety.","After the tour, open Search, type Saturn and tap the result to centre the planet.")],
  ["explore",t("Odkrywaj obiekty","Explore objects"),t("Przeglądaj fotografie i satelity. W zakładce „Tej nocy” sprawdzisz, co warto obserwować.","Browse photos and satellites. Check Tonight for observing suggestions.")],
  ...(desktop?[]:[["compass",t("Skieruj telefon na niebo","Point your phone at the sky"),t("Włącz kompas, aby widok podążał za telefonem. Wyłącz go, żeby ponownie przesuwać mapę ręcznie.","Enable the compass to follow your phone’s direction. Turn it off to move the sky manually.")]]),
  ["targets",t("Zapisz własny cel","Save your own target"),t("Przyciskiem plus dodasz obiekt o znanych współrzędnych. Tutaj też znajdziesz zapisane cele.","Use the plus button to add an object by coordinates and find your saved targets.")],
  ["settings",t("Dostosuj widok","Make it yours"),(telescope?t("Tutaj znajdziesz tryb nocny i panel teleskopu. ","Night mode and telescope controls are here. "):t("Tutaj włączysz tryb nocny. ","Turn on night mode here. "))+t("Wybierz „Przewodnik”, aby ponownie przejść te kroki.","Select Tour to repeat these steps.")],
 ];
 const current=Math.min(index,steps.length-1);
 const [id,title,body]=steps[current];
 function finish(){try{localStorage.setItem(key,"done")}catch{}close()}
 useLayoutEffect(()=>{
   const el=ref.current!;
   el.showModal();
   const back=(e:Event)=>{e.preventDefault();e.stopImmediatePropagation();finish()};
   window.addEventListener("wss-native-back",back,true);
   return ()=>{window.removeEventListener("wss-native-back",back,true);el.close()};
 },[]);
 useLayoutEffect(()=>{
   const node=id?document.querySelector<HTMLElement>('[data-guide="'+id+'"]'):null;
   const update=()=>measure(node?.getBoundingClientRect()??null);
   update();
   const observer=new ResizeObserver(update);
   if(node)observer.observe(node);
   observer.observe(document.documentElement);
   window.addEventListener("resize",update);
   return ()=>{observer.disconnect();window.removeEventListener("resize",update)};
 },[id]);
 const last=current===steps.length-1;
 const top=rect&&rect.top>innerHeight/2;
 return <dialog ref={ref} className={css.tour} aria-labelledby="tour-title" onCancel={e=>{e.preventDefault();finish()}}>
  {rect&&rect.width>0?<div className={css.focus} style={{left:rect.left-2,top:rect.top-2,width:rect.width+4,height:rect.height+4}}/>:<div className={css.shade}/>}
  <section className={css.card} style={rect?top?{bottom:innerHeight-rect.top+16}:{top:rect.bottom+16}:{top:"50%",transform:"translateY(-50%)"}}>
   <header><span>WSS Observatory · {current+1} / {steps.length}</span><button onClick={finish}>{t("Pomiń","Skip")}</button></header>
   <div aria-live="polite" aria-atomic="true"><h2 id="tour-title">{title}</h2><p>{body}</p></div>
   <footer>{current>0&&<button onClick={()=>setIndex(current-1)}>{t("Wstecz","Back")}</button>}
   <button className={css.next} onClick={()=>last?finish():setIndex(current+1)}>{last?t("Otwórz niebo","View sky"):t("Dalej","Next")}</button></footer>
  </section>
 </dialog>
}
