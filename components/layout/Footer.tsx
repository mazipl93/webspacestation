import Link from "next/link";
import WssLogo from "@/components/brand/WssLogo";
import CookieSettingsButton from "@/components/consent/CookieSettingsButton";
import SocialFollowStrip from "@/components/social/SocialFollowStrip";
import { WSS_SOCIAL_SECONDARY } from "@/lib/social/wss-social-links";

const FOOTER_NAV = {
  Nawigacja: [
    { label: "Aktualności", href: "/aktualnosci" },
    { label: "Misje", href: "/misje" },
    { label: "Astronomia", href: "/astronomia" },
    { label: "Nauka", href: "/nauka" },
    { label: "Technologie kosmiczne", href: "/technologie" },
    { label: "ISS i załogi", href: "/iss" },
    { label: "Ziemia z kosmosu", href: "/ziemia-z-kosmosu" },
  ],
  Tematy: [
    { label: "NASA", href: "/nasa" },
    { label: "SpaceX", href: "/spacex" },
    { label: "ESA", href: "/esa" },
    { label: "James Webb (JWST)", href: "/jwst" },
    { label: "Program Artemis", href: "/artemis" },
    { label: "Mars", href: "/mars" },
    { label: "Księżyc", href: "/ksiezyc" },
    { label: "Stacja kosmiczna", href: "/stacja-kosmiczna" },
    { label: "Czarne dziury", href: "/czarne-dziury" },
    { label: "Egzoplanety", href: "/egzoplanety" },
    { label: "Starlink", href: "/starlink" },
    { label: "Blue Origin", href: "/blue-origin" },
  ],
  Odkrywaj: [
    { label: "ISS tracker na żywo", href: "/mapa" },
    { label: "Terminal zorzy polarnej (Kp)", href: "/zorza" },
    { label: "Starty rakiet na żywo", href: "/starty" },
    { label: "Galeria zdjęć", href: "/galeria" },
    { label: "Wideo", href: "/wideo" },
    { label: "Subskrypcje RSS", href: "/rss" },
  ],
  Społeczność: WSS_SOCIAL_SECONDARY.map((p) => ({
    label: p.label,
    href: p.url,
  })),
} as const;

const FOOTER_LEGAL = [
  { label: "Kontakt", href: "/kontakt" },
  { label: "Polityka prywatności", href: "/polityka-prywatnosci" },
  { label: "Szukaj", href: "/search" },
] as const;

export default function Footer() {
  return <footer className="relative bg-[var(--wss-footer)] px-5 py-10 text-[var(--wss-text)] sm:px-10">
    <div className="mx-auto max-w-[1500px]">
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-[var(--wss-rule)] pb-6">
        <WssLogo asLink height={60} /><SocialFollowStrip variant="footer" />
      </div>
      <nav aria-label="Nawigacja w stopce" className="grid grid-cols-2 gap-6 py-7 md:grid-cols-4">
        {Object.entries(FOOTER_NAV).map(([name,links]) => <section key={name}><h2 className="mb-3 text-lg font-semibold">{name}</h2><ul className="space-y-2">{links.map(link => <li key={link.href}><Link className="text-sm text-[var(--wss-muted)] hover:text-white" href={link.href}>{link.label}</Link></li>)}</ul></section>)}
      </nav>
      <div className="flex flex-wrap items-center gap-4 border-t border-[var(--wss-rule)] pt-5 text-xs"><span>© Web Space Station</span>{FOOTER_LEGAL.map(link=><Link key={link.href} href={link.href}>{link.label}</Link>)}<CookieSettingsButton className="text-xs" /></div>
    </div>
  </footer>;
}
