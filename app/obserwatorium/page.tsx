import type {Metadata} from "next";
import Planetarium3D from "@/components/planetarium/Planetarium3D";
import {getSiteUrl} from "@/lib/site-url";
export const metadata:Metadata={title:"Obserwatorium WSS · niebo 3D",description:"Niezależna symulacja nieba 3D WSS, rzeczywiste pozycje gwiazd i obiektów Atlasu.",alternates:{canonical:getSiteUrl()+"/obserwatorium"},robots:{index:false,follow:true}};
export default function PlanetariumPage(){return <Planetarium3D standalone/>}
