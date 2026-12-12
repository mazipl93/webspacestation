# Publiczny instalator WSS Observatory — ALPHA.18 (12.12.2026)

Wyłącznie istniejący Worker webspacestation-free-staging na Workers Free. Bez R2, płatnych usług, zmian DNS i kluczy podpisujących.

Kod: /aplikacja, /pobierz/wss-observatory.apk. Przycisk sprawdza HEAD i pozostaje nieaktywny, dopóki plik nie jest dostępny. APK 48 371 472 bajtów, SHA-256 414c2f9026a325a23c603ed087107cd31768bc124929d2e012095d3e7a04a23d. Zgodność przesłanego APK z HANDOFF zweryfikowano lokalnie. Podpis był wcześniej sprawdzony przez Work.

Brak możliwości przesłania dużych binariów z obecnego czatu na GitHub/Cloudflare. Dwa gotowe pliki (24 MiB i 23 205 648 bajtów) są w załączniku WSS-Observatory-alpha18-cloudflare-assets.zip. W autoryzowanym Work/terminalu rozpakuj ZIP w katalogu repozytorium na aktualnej migration/cloudflare-free. Zachowaj ścieżki public/downloads/observatory/3.0-alpha.18/part-01.bin i part-02.bin. Sprawdź, że oba pliki nie są ignorowane przez Git. Przed commitem połącz je kontrolnie:
```bash
cat public/downloads/observatory/3.0-alpha.18/part-*.bin | sha256sum
git add public/downloads/observatory/3.0-alpha.18/
git commit -m "Publish signed Observatory alpha.18 APK as Cloudflare static assets"
git push origin migration/cloudflare-free
```
Sprawdź Cloudflare build, HTTP HEAD i pobierz plik bez logowania:
```bash
curl -fL https://webspacestation-free-staging.dawidm948.workers.dev/pobierz/wss-observatory.apk -o /tmp/wss-alpha18.apk
sha256sum /tmp/wss-alpha18.apk
```
Porównaj SHA-256 i długość, sprawdź przycisk /aplikacja na telefonie i komputerze. Nie deklaruj publicznego wydania przed tym testem. Nie uruchamiaj płatnych usług. Kod strony i strumieniowania nie został jeszcze przetestowany na Workerze.
