import type { Metadata } from "next";
import WebSky from "@/components/planetarium/WebSky";
import { getSiteUrl } from "@/lib/site-url";

const url = getSiteUrl() + "/obserwatorium";
const title = "WSS Observatory · Planetarium online i interaktywna mapa nieba";
const description = "Sprawdź, co widać dziś na niebie. Znajdź gwiazdy, planety i księżyce, zmieniaj miejsce i czas obserwacji oraz oglądaj zdjęcia obiektów z Atlasu kosmosu.";
const image = "/social/observatory.jpg";
export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical: url },
  robots: { index: true, follow: true },
  openGraph: { title, description, url, type: "website", locale: "pl_PL",
    siteName: "Web Space Station", images: [{ url: image, width: 1200, height: 630, alt: title }] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function PlanetariumPage() {
  const app = {
    "@context": "https://schema.org", "@type": "WebApplication",
    name: "WSS Observatory", url, description, inLanguage: "pl",
    applicationCategory: "EducationalApplication", operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "PLN" },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(app).replace(/</g,"\\u003c")}} />
    <p className="sr-only">{description}</p>
    <WebSky />
  </>;
}
