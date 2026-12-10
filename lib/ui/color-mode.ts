export const COLOR_MODE_KEY="wss-color-mode";
export type ColorMode="system"|"light"|"dark";
export function parseColorMode(value:unknown):ColorMode{return value==="light"||value==="dark"?value:"system"}
export function resolveColorMode(value:ColorMode,dark:boolean):"light"|"dark"{return value==="system"?(dark?"dark":"light"):value}
export const COLOR_MODE_BOOTSTRAP=`(()=>{const root=document.documentElement;let v="system";try{const stored=localStorage.getItem("wss-color-mode");if(stored==="light"||stored==="dark")v=stored}catch{}const resolved=v==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):v;root.dataset.colorPreference=v;root.dataset.colorMode=resolved;root.style.colorScheme="only "+resolved;})()`;

