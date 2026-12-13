// FITS: one-based pixel centres measured from the lower left.
export type Avm={asset:string;credit:string;sha256:string;w:number;h:number;x:number;y:number;sx:number;sy:number;rot:number;ra:number;dec:number};
const rad=Math.PI/180;
export function checkAvm(raw:unknown):Avm{
 const a=raw as Avm;
 if(!a||typeof a.asset!=="string"||!/^[_a-z0-9-]{2,64}$/.test(a.asset)||typeof a.credit!=="string"||!a.credit.trim()||a.credit.length>500||typeof a.sha256!=="string"||!/^[a-f0-9]{64}$/.test(a.sha256))throw Error("Brak identyfikatora, podpisu lub sumy zdjęcia.");
 const {asset,credit,sha256,w,h,x,y,sx,sy,rot,ra,dec}=a;
 if(![w,h,x,y,sx,sy,rot,ra,dec].every(Number.isFinite)||w<1||h<1||w>100000||h>100000||x<0||x>w||y<0||y>h||sx>=0||sy<=0||Math.abs(sx/sy+1)>.0001||-sx*w>15||sy*h>15||Math.min(-sx*w,sy*h)<.00001||Math.abs(rot)>360||ra<0||ra>=360||Math.abs(dec)>90)throw Error("Niepoprawna geometria AVM.");
 return {asset,credit,sha256,w,h,x,y,sx,sy,rot,ra,dec};
}
export function avmTarget(a:Avm,ra:number,dec:number){
 const d=dec*rad,h=a.dec*rad,l=(ra-a.ra)*rad,t=a.rot*rad;
 const den=Math.sin(h)*Math.sin(d)+Math.cos(h)*Math.cos(d)*Math.cos(l);
 const e=Math.cos(d)*Math.sin(l)/den/rad,n=(Math.cos(h)*Math.sin(d)-Math.sin(h)*Math.cos(d)*Math.cos(l))/den/rad;
 const x=(a.x-.5+(e*Math.cos(t)+n*Math.sin(t))/a.sx)/a.w;
 const y=1-(a.y-.5+(n*Math.cos(t)-e*Math.sin(t))/a.sy)/a.h;
 if(!(den>0&&x>=0&&x<=1&&y>=0&&y<=1))throw Error("Obiekt znajduje się poza kadrem. Sprawdź współrzędne i zdjęcie.");
 return {x,y};
}
export function avmGrid(a:Avm){
 const t=a.rot*rad,r=a.ra*rad,d=a.dec*rad;
 const directions=Array.from({length:169},(_,i)=>{
  const x=(i%13*a.w/12+.5-a.x)*a.sx*rad,y=(Math.floor(i/13)*a.h/12+.5-a.y)*a.sy*rad;
  const e=x*Math.cos(t)-y*Math.sin(t),n=x*Math.sin(t)+y*Math.cos(t),v=Math.cos(d)-n*Math.sin(d);
  return [v*Math.cos(r)-e*Math.sin(r),v*Math.sin(r)+e*Math.cos(r),Math.sin(d)+n*Math.cos(d)].map(z=>z/Math.hypot(1,e,n));
 });
 return {asset:a.asset,sha256:a.sha256,steps:12,method:"avm",directions};
}
export const hubbleUrl=(asset:string,thumb=false)=>"https://cdn.esahubble.org/archives/images/"+(thumb?"thumb300y":"large")+"/"+asset+".jpg";
export async function readAvm(asset:string){
 if(!/^[_a-z0-9-]{2,64}$/.test(asset))throw Error("Wpisz identyfikator zdjęcia ESA/Hubble.");
 const r=await fetch(hubbleUrl(asset),{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:AbortSignal.timeout(30000)});
 if(!r.ok||!r.headers.get("content-type")?.startsWith("image/jpeg")||Number(r.headers.get("content-length"))>25000000)throw Error("Nie udało się pobrać JPEG do 25 MB.");
 const bytes=await r.arrayBuffer();
 if(bytes.byteLength>25000000)throw Error("Plik przekracza 25 MB.");
 const text=new TextDecoder().decode(bytes.slice(0,2000000)),start=text.indexOf("<x:xmpmeta"),end=text.indexOf("</x:xmpmeta>");
 if(start<0||end<=start)throw Error("Brak metadanych XMP.");
 const doc=new DOMParser().parseFromString(text.slice(start,end+12),"application/xml");
 const attr=(name:string)=>Array.from(doc.getElementsByTagName("*")).find(n=>n.hasAttribute(name))?.getAttribute(name)??doc.getElementsByTagName(name)[0]?.textContent?.trim()??"";
 const spatial=(k:string)=>attr("avm:Spatial."+k);
 if(spatial("CoordsystemProjection")!=="TAN"||!["ICRS","FK5"].includes(spatial("CoordinateFrame"))||!["J2000","2000","2000.0"].includes(spatial("Equinox"))||!spatial("Rotation")||spatial("CDMatrix"))throw Error("Ten kadr wymaga odrębnej kalibracji. Obsługiwane są zdjęcia TAN J2000 z obrotem i skalą.");
 const pair=(k:string)=>Array.from(doc.getElementsByTagName("avm:Spatial."+k)[0]?.getElementsByTagName("rdf:li")??[]).map(el=>Number(el.textContent));
 const [w,h]=pair("ReferenceDimension"),[x,y]=pair("ReferencePixel"),[ra,dec]=pair("ReferenceValue"),[sx,sy]=pair("Scale");
 const sha256=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
 const data=checkAvm({asset,w,h,x,y,ra,dec,sx,sy,rot:Number(spatial("Rotation")),credit:attr("photoshop:Credit"),sha256});
 const image=await createImageBitmap(new Blob([bytes],{type:"image/jpeg"}));
 try{if(Math.abs((image.width/image.height)/(w/h)-1)>.02)throw Error("Proporcje kadru nie zgadzają się z metadanymi.")}finally{image.close()}
 return data;
}
