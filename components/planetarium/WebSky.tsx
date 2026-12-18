"use client";
import Planetarium3D from "./Planetarium3D";

const encoder = new TextEncoder();
async function project(input: string, fly: (ra: number, dec: number) => () => void) {
  const code = input.trim().toUpperCase();
  if (!/^WSS J\d{4}\+\d{4}$/.test(code) || !crypto.subtle) return;
  const bytes = encoder.encode(code);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  if (Array.from(digest, b=>b.toString(16).padStart(2,"0")).join("") !==
    "c704af2fad34888c66d63d2598024ee41d9afaca50b870d945ac478bf8c2f605") return;
  if (document.querySelector("dialog[data-projection]")) return;
  const dialog = document.createElement("dialog");
  dialog.dataset.projection = "";
  dialog.style.cssText = "position:fixed;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;background:transparent;color:#ffe1a6;border:0;padding:0;overflow:hidden";
  const label = document.createElement("button");
  label.style.cssText = "position:absolute;left:50%;bottom:15%;transform:translateX(-50%);background:#020409dc;color:inherit;padding:15px 25px;border:1px solid #ffd39755;border-radius:32px;white-space:nowrap;cursor:pointer";
  label.textContent = "Namierzanie sygnału…  ×";
  label.onclick = () => dialog.close();
  dialog.append(label);
  document.body.append(dialog);
  dialog.showModal();
  dialog.focus();
  const restore = fly((Number(code.slice(5,7))+Number(code.slice(7,9))/60)*15,Number(code.slice(10,12)));
  const frame = document.createElement("iframe");
  const abort = new AbortController();
  const {signal} = abort;
  window.addEventListener("message", evt=>{
    if(evt.source===frame.contentWindow && evt.data==="end-projection") dialog.close();
  },{signal});
  dialog.onclose = () => { abort.abort(); restore(); dialog.remove() };
  try {
    const start=performance.now();
    while(!signal.aborted && performance.now()-start<4800){
      const dt=(performance.now()-start)/1000;
      const stamp=(37+Math.min(dt,1.5)-Math.max(0,dt-1.5)*7).toFixed(2);
      label.textContent=(dt<1.5?"Namierzanie sygnału":dt<3?"Zakłócenia czasu":"Utracono synchronizację")+" · "+stamp+" s  ×";
      await new Promise(resolve=>setTimeout(resolve,75));
    }
    if(signal.aborted)return;
    const response = await fetch("/sky-aux.dat",{signal,cache:"no-cache"});
    if(!response.ok)throw Error();
    const data = Uint8Array.from(atob(await response.text()), c=>c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw",bytes,"PBKDF2",false,["deriveKey"]);
    const aes = await crypto.subtle.deriveKey({name:"PBKDF2",salt:data.slice(0,16),iterations:240000,hash:"SHA-256"},key,{name:"AES-GCM",length:256},false,["decrypt"]);
    const html = await crypto.subtle.decrypt({name:"AES-GCM",iv:data.slice(16,28)},aes,data.slice(28));
    if(signal.aborted)return;
    frame.title = "Sygnał WSS";
    frame.allowFullscreen = true;
    frame.sandbox.add("allow-scripts");
    frame.style.cssText = "display:block;width:100%;height:100%;border:0;background:#020409";
    frame.srcdoc = new TextDecoder().decode(html);
    dialog.replaceChildren(frame);
    frame.focus();
  } catch {
    label.textContent = "Utracono sygnał. Zamknij ×";
  }
}
export default function WebSky(){return <Planetarium3D standalone projection={project}/>}
