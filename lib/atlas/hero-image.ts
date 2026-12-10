import type {AtlasImage} from "./editorial";
// Temporary compatibility for the historical M31 cover. An editor-selected new image wins.
const original="https://cdn.esahubble.org/archives/images/publicationjpg/heic1502a.jpg";
export function atlasHeroImage(slug:string,image:AtlasImage|null|undefined):AtlasImage|null{
 if(!image)return null;
 if(slug!=="m31"||image.url!==original)return image;
 return {url:"https://cdn.esahubble.org/archives/images/screen/heic1112f.jpg",credit:"ESA/Hubble & Digitized Sky Survey 2. Acknowledgment: Davide De Martin (ESA/Hubble)",caption:"Szerokokątne zdjęcie całej Galaktyki Andromedy z naziemnego przeglądu DSS2.",sourceUrl:"https://esahubble.org/images/heic1112f/",license:"CC BY 4.0 (ESA/Hubble)"};
}
export function atlasHeroPreviewUrl(slug:string,url:string):string{
 return slug==="m31"&&url===original?"https://cdn.esahubble.org/archives/images/screen/heic1112f.jpg":url;
}
