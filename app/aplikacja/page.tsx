import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";

export const metadata: Metadata = {
  title: "WSS Observatory | Pobierz aplikację",
  description: "Bezpłatne planetarium WSS Observatory. Pobierz testową wersję alpha na Androida. Wersja iOS w przygotowaniu.",
};

const version = "3.0-alpha.34";
const apk = "https://github.com/mazipl93/webspacestation/releases/download/observatory-3.0-alpha.34/WSS-Observatory-3.0-alpha.34.apk?download=1";
const sha256 = "14bbe75b7524bab7673a164eba9f2d4d2bfcee86cbabe87d7ee7c03d980f1298";

export default function AppDownloadPage() {
  return (
    <main className="wss-download">
      <style>{`
        .wss-download{color-scheme:dark;position:relative;min-height:100svh;background:#080e19;color:#eef3fb;font-family:var(--font-geist-sans),Arial,sans-serif;line-height:1.6;padding:0 24px 48px;isolation:isolate}
        .wss-download *{box-sizing:border-box}
        .wss-download a{color:inherit;text-decoration:none}
        .wss-download a:focus-visible{outline:2px solid #9ed5ff;outline-offset:5px}
        .wss-download .wrap{max-width:1080px;margin:auto}
        .wss-download .top{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:24px 0;border-bottom:1px solid #253044}
        .wss-download .brand{display:flex;align-items:center;gap:12px;font-size:12px;font-weight:700;letter-spacing:.13em}
        .wss-download .brand img{width:44px;height:44px;object-fit:contain}
        .wss-download .back{font-size:13px;color:#b8c6dc}
        .wss-download .hero{position:relative;padding:70px 0 42px;overflow:hidden}
        .wss-download .hero:after{content:"";position:absolute;z-index:-1;right:-110px;top:-150px;width:560px;height:560px;border:1px solid #25364e;border-radius:50%;box-shadow:0 0 0 42px #111c2c,0 0 0 43px #26374c,0 0 0 84px #0e1725;pointer-events:none;opacity:.5}
        .wss-download .eyebrow{font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;color:#9eb8d4}
        .wss-download h1{font-size:clamp(48px,8vw,100px);font-weight:650;line-height:.98;letter-spacing:-.06em;margin:19px 0 24px;color:#f5f8fc}
        .wss-download h1 span{display:block;color:#a6bad3}
        .wss-download .intro{max-width:650px;font-size:clamp(16px,2.5vw,20px);color:#c3d0e3}
        .wss-download .status{display:inline-flex;align-items:center;gap:8px;margin-top:24px;padding:7px 12px;border:1px solid #805d36;color:#ffd29b;background:#291e17;font-size:12px;letter-spacing:.06em;font-weight:700}
        .wss-download .grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:12px 0 32px}
        .wss-download .platform{display:flex;flex-direction:column;min-width:0;padding:26px;background:#111b2b;border:1px solid #34445a}
        .wss-download .platform.ios{background:#0d1522;border-color:#263447}
        .wss-download .platform h2{color:#f5f8fc;font-size:29px;font-weight:650;letter-spacing:-.035em;margin:13px 0 5px}
        .wss-download .platform p{color:#bac9dc;font-size:15px;margin:0 0 18px}
        .wss-download .platform svg{width:32px;height:32px;color:#d4e5f5}
        .wss-download .meta{font-size:12px;color:#bac9dc;margin:auto 0 14px;letter-spacing:.025em}
        .wss-download .button{display:flex;align-items:center;justify-content:center;min-height:55px;padding:14px 18px;font-size:16px;font-weight:700;border-radius:4px;text-align:center;background:#e6eefb;color:#0c192a;transition:background .15s}
        .wss-download a.button:hover{background:#fff}
        .wss-download button.button{background:#182334;border:1px solid #34445a;color:#a4b2c5;cursor:not-allowed}
        .wss-download .notice{border-left:3px solid #d5a467;background:#1a1c24;padding:22px 24px;margin:0 0 30px}
        .wss-download .notice h2,.wss-download .section h2{font-size:22px;font-weight:650;margin:0 0 8px;color:#f5f8fc}
        .wss-download .notice p,.wss-download .section p,.wss-download .section li{color:#c1cde0;font-size:15px;margin:8px 0}
        .wss-download .lower{display:grid;grid-template-columns:1fr 1fr;gap:32px;border-top:1px solid #29384b;padding-top:30px}
        .wss-download .section ol{padding-left:22px;margin:12px 0}
        .wss-download .checksum{margin-top:24px;padding:14px 0;border-top:1px solid #29384b;color:#a5b7cd;font-size:12px}
        .wss-download .checksum code{display:block;overflow-wrap:anywhere;margin-top:5px;font-family:monospace;color:#c8d6e8}
        .wss-download footer{display:flex;gap:18px;flex-wrap:wrap;justify-content:space-between;border-top:1px solid #29384b;padding-top:22px;margin-top:30px;color:#a7b6cc;font-size:12px}
        .wss-download footer a,.wss-download .section a{text-decoration:underline;text-underline-offset:3px}
        @media(max-width:680px){.wss-download{padding:0 18px 30px}.wss-download .top{padding:17px 0}.wss-download .brand{letter-spacing:.06em;font-size:11px}.wss-download .brand img{width:32px;height:32px}.wss-download .hero{padding:48px 0 26px}.wss-download .grid,.wss-download .lower{grid-template-columns:1fr;gap:14px}.wss-download .platform{padding:22px}.wss-download .notice{padding:18px}.wss-download .hero:after{opacity:.22}}
        @media(prefers-reduced-motion:reduce){.wss-download .button{transition:none}}
      `}</style>
      <div className="wrap">
        <header className="top">
          <Link className="brand" href="/"><Image src="/brand/wss-logo.png" alt="" width={44} height={44} unoptimized />WEB SPACE STATION</Link>
          <Link className="back" href="/">← Portal WSS</Link>
        </header>
        <section className="hero">
          <div className="eyebrow">Mobilne obserwatorium · WSS</div>
          <h1>WSS <span>Observatory.</span></h1>
          <p className="intro">Odkrywaj nocne niebo z telefonu. Poznawaj gwiazdy, planety i obiekty głębokiego kosmosu, przeglądaj fotografie astronomiczne i sprawdzaj pozycje obiektów na interaktywnej mapie nieba.</p>
          <div className="status">WCZESNY DOSTĘP / ALPHA 34</div>
        </section>
        <section className="grid" aria-label="Wybierz platformę">
          <article className="platform">
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M5 19a11 11 0 0 1 22 0v5H5zM10 10 7 5m15 5 3-5"/><circle cx="11" cy="16" r="1" fill="currentColor"/><circle cx="21" cy="16" r="1" fill="currentColor"/></svg>
            <h2>Android</h2>
            <p>Bezpłatna wersja testowa. Instalator APK do pobrania bezpośrednio, poza Google Play.</p>
            <div className="meta">{version} · 92,4 MB · Android 8.0+ (minimum techniczne)</div>
            <a className="button" href={apk}>Pobierz APK na Androida ↓</a>
          </article>
          <article className="platform ios">
            <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M21 7c1.6-1.6 2.4-3.4 2.3-5.3-2 .2-4 1.3-5.2 2.8-1 1.2-2 3.1-1.7 4.9 1.8.1 3.5-.9 4.6-2.4ZM26.6 18c0-3.5 2.8-5.3 2.9-5.4-1.6-2.4-4.1-2.7-5-2.7-2.1-.2-4.1 1.3-5.2 1.3s-2.7-1.3-4.5-1.3c-2.3 0-4.4 1.4-5.6 3.5-2.4 4.2-.6 10.4 1.7 13.8 1.2 1.7 2.6 3.5 4.4 3.4 1.7-.1 2.4-1.1 4.5-1.1 2.1 0 2.7 1.1 4.6 1 1.9 0 3.1-1.7 4.2-3.4 1.3-1.9 1.8-3.8 1.9-3.9-.1 0-3.9-1.5-3.9-5.2Z" transform="translate(-3 0)"/></svg>
            <h2>iOS</h2>
            <p>Wersja dla iPhone’a jest w planach. Nie jest jeszcze dostępna do pobrania.</p>
            <div className="meta">Data premiery nie została ustalona.</div>
            <button type="button" className="button" disabled>Wkrótce</button>
          </article>
        </section>
        <aside className="notice" aria-label="Informacje o wersji alpha">
          <h2>Pierwsze kroki w ALPHA.34</h2>
          <p>Wpisz nazwę miejscowości i wybierz ją z listy. Katalog działa offline i obejmuje ponad 278 tys. miejscowości, w tym ponad 45 tys. w Polsce. Przewodnik w ośmiu krokach pokaże Ci, jak poruszać się po niebie, szukać obiektów i zmieniać czas. Możesz go pominąć i wrócić do niego w menu <strong>Ustawienia → Przewodnik</strong>.</p>
          <p>Mapa obejmuje 500 000 gwiazd. W sekcji „Odkrywaj” znajdziesz też planety i księżyce. Pozycje 16 dodatkowych księżyców obejmują okres od grudnia 2026 do końca 2027 roku.</p>
          <h2>Wersja testowa</h2>
          <p>Kompas zależy od czujników telefonu. Sterowanie teleskopem jest eksperymentalne. Do testów używaj symulatora ASCOM Alpaca.</p>
          <p>Udostępniamy wczesną wersję ALPHA do dobrowolnych testów. Mogą występować błędy, spadki wydajności, problemy z kompatybilnością, niepełne dane astronomiczne lub utrata lokalnych ustawień. Funkcje i wygląd mogą zmienić się bez uprzedzenia.</p>
          <p>Aplikacja ma charakter edukacyjny i obserwacyjny. Nie należy używać jej do nawigacji ani działań, w których błędne wskazanie może zagrozić zdrowiu, bezpieczeństwu lub mieniu. Nie gwarantujemy nieprzerwanej dostępności ani dokładności danych. Informacja ta nie ogranicza praw użytkownika wynikających z obowiązujących przepisów.</p>
        </aside>
        <div className="lower">
          <section className="section">
            <h2>Jak zainstalować?</h2>
            <ol>
              <li>Pobierz plik APK na telefon z Androidem.</li>
              <li>Otwórz pobrany plik. Jeśli system poprosi o zgodę na instalację z tego źródła, sprawdź nazwę pliku i potwierdź wyłącznie dla zaufanego źródła. Nie wyłączaj Play Protect.</li>
              <li>Po instalacji możesz ponownie wyłączyć zgodę na instalację z tego źródła.</li>
            </ol>
            <p>Przy aktualizacji starszej wersji podpisanej innym certyfikatem może być konieczne jej odinstalowanie, co usuwa dane lokalne. Nowsze wydania powinny zachowywać ten sam podpis.</p>
          </section>
          <section className="section">
            <h2>Pomóż nam rozwijać aplikację</h2>
            <p>Twoje uwagi są istotne. Jeżeli zauważysz błąd, opisz model telefonu, wersję Androida, wersję aplikacji i okoliczności jego wystąpienia. Nie przesyłaj danych osobowych ani dokładnej lokalizacji, jeśli nie są niezbędne.</p>
            <p><Link href="/kontakt">Zgłoś błąd lub sugestię →</Link></p>
            <p>Nie masz telefonu z Androidem? Wypróbuj <Link href="/obserwatorium">obserwatorium w przeglądarce</Link>.</p>
          </section>
        </div>
        <div className="checksum">SHA-256 pliku APK (kontrola integralności)<code>{sha256}</code></div>
        <footer><span>© Web Space Station · WSS Observatory</span><Link href="/polityka-prywatnosci">Polityka prywatności portalu</Link></footer>
      </div>
    </main>
  );
}
