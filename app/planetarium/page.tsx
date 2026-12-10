import type {Metadata} from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SkySection from "@/components/home/SkySection";
import Link from "next/link";
import {getSiteUrl} from "@/lib/site-url";
import s from "./Planetarium.module.css";
const description="Niezależne planetarium Web Space Station: mapa nieba, pozycje planet, obiekty Atlasu, godziny obserwacji i prognoza zachmurzenia.";
export const metadata:Metadata={title:"Planetarium WSS · mapa nieba i planer",description,alternates:{canonical:getSiteUrl()+"/planetarium"},robots:{index:false,follow:true}};
export default function PlanetariumPage(){return <><Navbar/><main className={s.main}><div className={s.wrap}><header className={s.head}><p><Link href="/">Web Space Station</Link> / Narzędzia obserwacyjne</p><h1>Planetarium WSS</h1><p>{description}</p><small>Wersja alfa · katalog ograniczony · bez Stellarium</small></header><SkySection expanded/><section className={s.info}><h2>Jak korzystać z planetarium?</h2><p>Wybierz miasto, datę, godzinę i sprzęt. Wyszukaj obiekt z katalogu, a następnie sprawdź jego wysokość, kierunek oraz przebieg nad horyzontem. Prognoza pogody obejmuje najbliższe siedem dni. Karty <Link href="/atlas-kosmosu">Atlasu kosmosu</Link> zawierają szczegóły i rzeczywiste fotografie.</p><p>To pierwsza wersja własnego narzędzia obserwacyjnego, nie pełny katalog gwiazd. Obliczenia wykorzystują Astronomy Engine, a dane pogodowe Open-Meteo. Widoczność zależy również od lokalnego horyzontu, zanieczyszczenia światłem i sprzętu.</p></section></div></main><Footer/></>}
