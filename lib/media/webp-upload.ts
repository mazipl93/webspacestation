// Shared upload limits. The existing Supabase bucket accepts only WebP up to 5 MiB.
export const SOURCE_MAX_BYTES = 25 * 1024 * 1024;
export const WEBP_MAX_BYTES = 5 * 1024 * 1024;
export const WEBP_MAX_SIDE = 1920;
export const SOURCE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

/** Bounded container/header validation, not a full image decoder. Reject animations. */
export function inspectUploadWebp(bytes: Uint8Array): { width: number; height: number } {
  const fail = (): never => { throw new Error("Nieprawidłowy lub nieobsługiwany plik WebP."); };
  if (bytes.length < 25 || bytes.length > WEBP_MAX_BYTES) return fail();
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (i: number) => String.fromCharCode(...bytes.subarray(i, i + 4));
  const u24 = (i: number) => bytes[i] | (bytes[i+1] << 8) | (bytes[i+2] << 16);
  if (tag(0) !== "RIFF" || tag(8) !== "WEBP" || view.getUint32(4, true) + 8 !== bytes.length) return fail();
  let canvas: {width:number;height:number} | undefined;
  let picture: {width:number;height:number} | undefined;
  for (let i=12; i<bytes.length;) {
    if (i+8>bytes.length) return fail();
    const kind=tag(i), size=view.getUint32(i+4,true), start=i+8;
    const end=start+size+(size%2);
    if (end>bytes.length) return fail();
    if (kind==="ANIM" || kind==="ANMF") return fail();
    if (kind==="VP8X") {
      if (canvas || i!==12 || size!==10 || (bytes[start]&2)) return fail();
      canvas={width:u24(start+4)+1,height:u24(start+7)+1};
    } else if (kind==="VP8 ") {
      if (picture || size<10 || (bytes[start]&1) || bytes[start+3]!==0x9d || bytes[start+4]!==1 || bytes[start+5]!==0x2a) return fail();
      picture={width:view.getUint16(start+6,true)&0x3fff,height:view.getUint16(start+8,true)&0x3fff};
    } else if (kind==="VP8L") {
      if (picture || size<5 || bytes[start]!==0x2f) return fail();
      const bits=view.getUint32(start+1,true);
      if (bits>>>29) return fail();
      picture={width:(bits&0x3fff)+1,height:((bits>>>14)&0x3fff)+1};
    }
    i=end;
  }
  if (!picture || picture.width<1 || picture.height<1 ||
      picture.width>WEBP_MAX_SIDE || picture.height>WEBP_MAX_SIDE ||
      (canvas && (canvas.width!==picture.width || canvas.height!==picture.height))) return fail();
  return picture;
}
