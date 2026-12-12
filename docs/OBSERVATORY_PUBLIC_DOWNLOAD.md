# WSS Observatory — publiczne pobieranie (12.12.2026)

Właściciel wybrał tymczasową dystrybucję bezpośrednio przez GitHub Releases. Nie używamy R2 ani dzielenia pliku.

- Podstrona: /aplikacja, istniejący Worker Cloudflare Free.
- APK: https://github.com/mazipl93/webspacestation/releases/download/observatory-3.0-alpha.18/WSS-Observatory-3.0-alpha.18.apk
- Publiczny pre-release potwierdzony przez GitHub API: plik 48371472 bajty, SHA-256 414c2f9026a325a23c603ed087107cd31768bc124929d2e012095d3e7a04a23d.
- Wdrożenia 5d65942 i bc8393f zakończyły się niepowodzeniem; Cloudflare check nie udostępnia szczegółowych logów. Usunięto zbędny dynamiczny endpoint i klienta sprawdzającego dostępność; podstrona ma zwykły link do zweryfikowanego APK, nawigacja wewnętrzna przez Next Link, obraz przez Next Image, poprawiono apostrof JSX. Nie wyłączano ESLint ani kontroli typów.
- Nie wykonano lokalnego pełnego builda; wymagane potwierdzenie Cloudflare Ready oraz test /aplikacja i pobrania. Bez zmian DNS, planów, bazy i płatnych zasobów.
