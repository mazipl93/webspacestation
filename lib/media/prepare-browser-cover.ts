import { SOURCE_MAX_BYTES, SOURCE_MIMES, WEBP_MAX_BYTES, WEBP_MAX_SIDE } from "./webp-upload";

/** Compress locally, not on Workers CPU. Cover images are intentionally static. */
export async function prepareBrowserCover(file: File): Promise<File> {
  if (!SOURCE_MIMES.some(mime=>mime===file.type)) throw new Error("Dozwolone formaty: JPG, PNG, WEBP, GIF.");
  if (!file.size || file.size>SOURCE_MAX_BYTES) throw new Error("Maksymalny rozmiar zdjęcia to 25 MB.");
  const url=URL.createObjectURL(file);
  try {
    const img=new Image();
    img.src=url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth*img.naturalHeight>64_000_000) throw new Error("Zdjęcie ma zbyt duże wymiary.");
    const scale=Math.min(1,WEBP_MAX_SIDE/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext("2d");
    if (!ctx) throw new Error("Przeglądarka nie obsługuje kompresji zdjęć.");
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    for(const quality of [0.82,0.65,0.48]){
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",quality));
      if(blob?.type==="image/webp" && blob.size<=WEBP_MAX_BYTES) return new File([blob],"cover.webp",{type:"image/webp"});
    }
    throw new Error("Nie udało się przygotować obrazu WebP do 5 MB.");
  } finally { URL.revokeObjectURL(url); }
}
