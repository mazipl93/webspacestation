export const COLOR_MODE_KEY="wss-color-mode";
export type ColorMode="system"|"light"|"dark";
export function parseColorMode(value:unknown):ColorMode{return value==="light"||value==="dark"?value:"system"}
export function resolveColorMode(value:ColorMode,dark:boolean):"light"|"dark"{return value==="system"?(dark?"dark":"light"):value}
export const COLOR_MODE_BOOTSTRAP=`(()=>{try{let v=localStorage.getItem("wss-color-mode");if(v!=="light"&&v!=="dark")v="system";const root=document.documentElement;root.dataset.colorPreference=v;root.dataset.colorMode=v==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):v;}catch{document.documentElement.dataset.colorMode=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}})();`;
