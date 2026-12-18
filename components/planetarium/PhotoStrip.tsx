"use client";
import {useObservatoryLocale} from "./ObservatoryLocale";
import {useEffect,useRef,type PointerEvent,type ReactNode} from "react";
import s from "./Planetarium3D.module.css";

/** Keep native touch scrolling and button activation; add horizontal mouse panning. */
export default function PhotoStrip({children}:{children:ReactNode}){
 const {language,t}=useObservatoryLocale();
 const ref=useRef<HTMLDivElement>(null);
 const drag=useRef<{id:number;x:number;left:number;active:boolean}|null>(null);
 const suppress=useRef(false);
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  const wheel=(e:WheelEvent)=>{
   if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
   const unit=e.deltaMode===1?16:e.deltaMode===2?el.clientWidth:1;
   const next=Math.max(0,Math.min(el.scrollWidth-el.clientWidth,el.scrollLeft+e.deltaY*unit));
   if(Math.abs(next-el.scrollLeft)<.5)return;
   e.preventDefault();el.scrollLeft=next;
  };
  el.addEventListener("wheel",wheel,{passive:false});
  return ()=>el.removeEventListener("wheel",wheel);
 },[]);
 function down(e:PointerEvent<HTMLDivElement>){
  suppress.current=false;
  if(e.pointerType!=="mouse"||e.button!==0||!e.isPrimary)return;
  drag.current={id:e.pointerId,x:e.clientX,left:e.currentTarget.scrollLeft,active:false};
 }
 function move(e:PointerEvent<HTMLDivElement>){
  const d=drag.current;if(!d||d.id!==e.pointerId)return;
  if(!(e.buttons&1)){finish(e);return}
  const dx=e.clientX-d.x;
  if(!d.active&&Math.abs(dx)<6)return;
  if(!d.active){d.active=true;e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.dataset.dragging="true"}
  e.preventDefault();e.currentTarget.scrollLeft=d.left-dx;
 }
 function finish(e:PointerEvent<HTMLDivElement>){
  const d=drag.current;if(!d||d.id!==e.pointerId)return;
  suppress.current=d.active;drag.current=null;
  delete e.currentTarget.dataset.dragging;
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
 }
 return <div ref={ref} className={s.photoStrip} tabIndex={0} role="region" aria-label={t("Galeria zdjęć. Przewijaj w lewo i w prawo.","Photo gallery. Scroll left or right.")}
 onPointerDown={down} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
 onPointerLeave={e=>{if(!drag.current?.active)finish(e)}}
 onDragStart={e=>e.preventDefault()}
 onClickCapture={e=>{if(suppress.current&&e.detail!==0){e.preventDefault();e.stopPropagation()}suppress.current=false}}
 onKeyDown={e=>{if(e.target!==e.currentTarget)return;const el=e.currentTarget;
  const step=Math.max(90,el.clientWidth*.8);
  const target=e.key==="ArrowLeft"?el.scrollLeft-step:e.key==="ArrowRight"?el.scrollLeft+step:e.key==="Home"?0:e.key==="End"?el.scrollWidth:null;
  if(target!==null){e.preventDefault();el.scrollTo({left:target})}
 }}>{children}</div>
}
