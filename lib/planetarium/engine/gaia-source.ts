/** Offline import contract only; Gaia is intentionally not merged into HYG rendering yet.
 * ESA Gaia DR3 gaia_source: ICRS at ref_epoch; G != V; BP-RP != B-V.
 * Keep source_id as decimal text: JavaScript Number cannot preserve 64-bit IDs.
 */
export type GaiaSource={release:"DR3"|"DR4";sourceId:string;ra:number;dec:number;epoch:number;g:number|null;bpRp:number|null;pmRa:number|null;pmDec:number|null;parallax:number|null};
export function parseGaiaSource(row:Record<string,unknown>,release:GaiaSource["release"]):GaiaSource{
 const id=row.source_id;
 if(typeof id!=="string"||! /^[1-9][0-9]{0,18}$/.test(id)||BigInt(id)>BigInt("9223372036854775807"))throw Error("Gaia source_id must be exact decimal text");
 const number=(key:string,nullable=false):number|null=>{const v=row[key];if(nullable&&(v===null||v===undefined||v===""))return null;if(typeof v!=="number"&&(typeof v!=="string"||!v.trim()))throw Error("Missing Gaia "+key);const n=Number(v);if(!Number.isFinite(n))throw Error("Invalid Gaia "+key);return n};
 const ra=number("ra")!,dec=number("dec")!,epoch=number("ref_epoch")!;
 if(ra<0||ra>=360||Math.abs(dec)>90||epoch<1900||epoch>2100)throw Error("Invalid Gaia coordinates or epoch");
 return {release,sourceId:id,ra,dec,epoch,g:number("phot_g_mean_mag",true),bpRp:number("bp_rp",true),pmRa:number("pmra",true),pmDec:number("pmdec",true),parallax:number("parallax",true)};
}
export function gaiaIdentifier(s:GaiaSource){return "Gaia "+s.release+" "+s.sourceId}
