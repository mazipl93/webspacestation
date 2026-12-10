import {requirePermission} from "@/lib/auth/guard";
import {canCreateArticle} from "@/lib/auth/permissions";
import {jsonError} from "@/lib/server/http";
export const runtime="nodejs";
export async function GET(request:Request){
 const guard=await requirePermission(canCreateArticle);if(!guard.ok)return guard.response;
 const name=(new URL(request.url).searchParams.get("name")??"").trim();
 if(!name||name.length>160)return jsonError(400,"INVALID_NAME","Podaj identyfikator katalogowy.");
 try{
  const res=await fetch("https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/S?"+encodeURIComponent(name),{next:{revalidate:86400*30},signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error("CDS");
  const xml=await res.text();
  const a=xml.match(/<jradeg>\s*([^<]+)<\/jradeg>/)?.[1],b=xml.match(/<jdedeg>\s*([^<]+)<\/jdedeg>/)?.[1];
  if(a===undefined||b===undefined)return jsonError(404,"NOT_FOUND","Brak współrzędnych w SIMBAD.");
  const ra=Number(a),dec=Number(b);if(!Number.isFinite(ra)||!Number.isFinite(dec)||ra<0||ra>=360||Math.abs(dec)>90)throw Error("Invalid coordinates");
  return Response.json({data:{id:name,ra,dec,source:"https://simbad.cds.unistra.fr/simbad/sim-id?Ident="+encodeURIComponent(name)}},{headers:{"Cache-Control":"private, no-store"}});
 }catch{return jsonError(503,"CDS_UNAVAILABLE","Katalog SIMBAD jest chwilowo niedostępny. Możesz wprowadzić dane ręcznie.");}
}
