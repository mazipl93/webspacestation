import {Capacitor,registerPlugin} from "@capacitor/core";
import {App} from "@capacitor/app";
import {Geolocation} from "@capacitor/geolocation";
import {nativeDevicePosition} from "../../lib/planetarium/device-position";
const platform=Capacitor.getPlatform();
if(Capacitor.isNativePlatform()){
 const launch=({url}={})=>{
  if(!url)return;
  try{
   const u=new URL(url),id=u.searchParams.get("target");
   if(u.protocol!=="wssobservatory:"||u.host!=="sky"||!id||!/^[a-z0-9-]{1,160}$/.test(id))return;
   history.replaceState(null,"","?target="+encodeURIComponent(id));
   window.dispatchEvent(new Event("wss-open-sky"));
  }catch{}
 };
 void App.addListener("appUrlOpen",launch);
 if(platform==="android")void App.addListener("backButton",()=>{
  const handled=!window.dispatchEvent(new Event("wss-native-back",{cancelable:true}));
  if(!handled)void App.minimizeApp().catch(()=>{});
 });
 void App.getLaunchUrl().then(launch).catch(()=>{});
 const aim=registerPlugin("SkyAim"),telescope=platform==="android"?registerPlugin("WssTelescope"):undefined;
 globalThis.wssNative={
  async watchSky(loc,callback){
   const listener=await aim.addListener("pointing",callback);
   try {await aim.start(loc)} catch(error){await listener.remove();throw error}
   return ()=>{void aim.stop();void listener.remove()};
  },
  platform,telescope,
  async wifi(){return (await aim.connection()).wifi},
  getLocation(requestPermission=true){return nativeDevicePosition(Geolocation,requestPermission)},
  async onActiveChange(callback){
   let changed=false;
   const listener=await App.addListener("appStateChange",state=>{changed=true;callback(state.isActive)});
   try{const state=await App.getState();if(!changed)callback(state.isActive)}catch(error){await listener.remove();throw error}
   return ()=>{void listener.remove()};
  }
 };
}
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource-variable/oswald";
void import("../observatory-mobile/shared.tsx").catch(error=>{const el=document.getElementById("notice");if(el)el.textContent="Błąd uruchomienia: "+String(error)});
