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
export function ObservatoryLanguageSwitch(){
 const {language,setLanguage,t}=useObservatoryLocale();
 return <label className={s.languageSwitch}><span>{t("Język","Language")}</span><select aria-label={t("Język obserwatorium","Observatory language")} value={language} onChange={e=>setLanguage(e.target.value==="en"?"en":"pl")}><option value="pl">Polski</option><option value="en">English</option></select></label>
}
