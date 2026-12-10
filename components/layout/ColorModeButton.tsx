"use client";
import {useEffect,useState} from "react";
import {Monitor,Sun,Moon} from "lucide-react";
import {COLOR_MODE_KEY,parseColorMode,resolveColorMode,type ColorMode} from "@/lib/ui/color-mode";
const labels:Record<ColorMode,string>={system:"Zgodny z urządzeniem",light:"Jasny",dark:"Ciemny"};
export default function ColorModeButton(){
 const [mode,setMode]=useState<ColorMode>("system");
 useEffect(()=>{const media=matchMedia("(prefers-color-scheme: dark)");
 function sync(){let v=parseColorMode(document.documentElement.dataset.colorPreference);try{const saved=localStorage.getItem(COLOR_MODE_KEY);if(saved!==null)v=parseColorMode(saved)}catch{}const resolved=resolveColorMode(v,media.matches);document.documentElement.dataset.colorPreference=v;document.documentElement.dataset.colorMode=resolved;document.documentElement.style.colorScheme="only "+resolved;document.querySelectorAll('meta[name="theme-color"]').forEach(m=>m.setAttribute("content",resolved==="light"?"#f5f3ee":"#101720"));setMode(v)}
 sync();media.addEventListener("change",sync);window.addEventListener("storage",sync);return()=>{media.removeEventListener("change",sync);window.removeEventListener("storage",sync)}},[]);
 function cycle(){const next:ColorMode=mode==="system"?"light":mode==="light"?"dark":"system";try{localStorage.setItem(COLOR_MODE_KEY,next)}catch{}const resolved=resolveColorMode(next,matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.colorPreference=next;document.documentElement.dataset.colorMode=resolved;document.documentElement.style.colorScheme="only "+resolved;document.querySelectorAll('meta[name="theme-color"]').forEach(m=>m.setAttribute("content",resolved==="light"?"#f5f3ee":"#101720"));setMode(next)}
 const Icon=mode==="system"?Monitor:mode==="light"?Sun:Moon;
 return <button type="button" className="wss-color-mode-button" onClick={cycle} aria-label={"Motyw: "+labels[mode]+". Kliknij, aby zmienić."} title={"Motyw: "+labels[mode]}><Icon size={20} aria-hidden="true"/><span className="sr-only">{labels[mode]}</span></button>
}
