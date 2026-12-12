import {Capacitor,registerPlugin} from "@capacitor/core";
import {App} from "@capacitor/app";
import {Geolocation} from "@capacitor/geolocation";
const platform=Capacitor.getPlatform();
if(Capacitor.isNativePlatform()){
 const aim=registerPlugin("SkyAim");
 globalThis.wssNative={
  async watchSky(loc,callback){
   const listener=await aim.addListener("pointing",callback);
   try {await aim.start(loc)} catch(error){await listener.remove();throw error}
   return ()=>{void aim.stop();void listener.remove()};
  },
  platform,
  async wifi(){return (await aim.connection()).wifi},
  async getLocation(){
   let p=await Geolocation.checkPermissions();
   if(p.coarseLocation!=="granted"&&p.location!=="granted")p=await Geolocation.requestPermissions({permissions:["coarseLocation"]});
   if(p.coarseLocation!=="granted"&&p.location!=="granted")throw Error("Brak zgody na lokalizację");
   const result=await Geolocation.getCurrentPosition({enableHighAccuracy:false,timeout:15000,maximumAge:60000});
   return {lat:result.coords.latitude,lon:result.coords.longitude};
  },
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
