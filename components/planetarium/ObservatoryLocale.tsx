"use client";
import {createContext,useCallback,useContext,useEffect,useMemo,useState,type ReactNode} from "react";
import s from "./Planetarium3D.module.css";
export type ObservatoryLanguage="pl"|"en";
const KEY="wss-observatory-language";
type Locale={language:ObservatoryLanguage;setLanguage:(value:ObservatoryLanguage)=>void;t:(pl:string,en:string)=>string};
const Context=createContext<Locale>({language:"pl",setLanguage:()=>{},t:pl=>pl});
export function ObservatoryLocale({children}:{children:ReactNode}){
 const [language,setValue]=useState<ObservatoryLanguage>("pl");
 useEffect(()=>{try{const saved=localStorage.getItem(KEY);setValue(saved==="pl"||saved==="en"?saved:navigator.language.toLowerCase().startsWith("pl")?"pl":"en")}catch{}},[]);
 const setLanguage=useCallback((value:ObservatoryLanguage)=>{setValue(value);try{localStorage.setItem(KEY,value)}catch{}},[]);
 const value=useMemo<Locale>(()=>({language,setLanguage,t:(pl,en)=>language==="pl"?pl:en}),[language,setLanguage]);
 return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useObservatoryLocale(){return useContext(Context)}
export function ObservatoryLanguageSwitch({cards=false}:{cards?:boolean}={}){
 const {language,setLanguage,t}=useObservatoryLocale();
 if(cards)return <div className={s.languageCards} role="group" aria-label={t("Język obserwatorium","Observatory language")}><span>{t("Język","Language")}</span><div>{(["pl","en"] as const).map(code=><button type="button" key={code} aria-pressed={language===code} onClick={()=>setLanguage(code)}><svg width="26" height="18" viewBox="0 0 30 20" aria-hidden="true">{code==="pl"?<><path fill="#fff" d="M0 0h30v10H0z"/><path fill="#dc143c" d="M0 10h30v10H0z"/></>:<><path fill="#012169" d="M0 0h30v20H0z"/><path stroke="#fff" strokeWidth="5" d="M0 0l30 20M30 0L0 20"/><path stroke="#c8102e" strokeWidth="2" d="M0 0l30 20M30 0L0 20"/><path stroke="#fff" strokeWidth="7" d="M15 0v20M0 10h30"/><path stroke="#c8102e" strokeWidth="4" d="M15 0v20M0 10h30"/></>}</svg><span>{code==="pl"?"Polski":"English"}</span><i aria-hidden="true"/></button>)}</div></div>;
 return <label className={s.languageSwitch}><span>{t("Język","Language")}</span><select aria-label={t("Język obserwatorium","Observatory language")} value={language} onChange={e=>setLanguage(e.target.value==="en"?"en":"pl")}><option value="pl">Polski</option><option value="en">English</option></select></label>
}
