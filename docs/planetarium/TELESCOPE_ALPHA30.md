# WSS Observatory 3.0 ALPHA.30, build 23 – 18 grudnia 2026

Kontynuacja eksperymentu Android 1086e17. Bez publikacji na /apk i bez zmian produkcji.
Wersja do testów, nie jest kalibracją fizycznego montażu.

## Telemetria i zegar

W ALPHA.29 zewnętrzny celownik pozostawał w ostatnim Az/Alt. Dla kierunku Kapelli
oznacza to około 13,05″ dryfu przez 1,25 s. Test odtwarza ten efekt i osobno
wprowadza 7,20″ błędu osi. Zachowanie błędu jest wymagane.
Przy śledzeniu gwiazdowym (lub nieznanym tempie przy założeniu gwiazdowego)
przeliczamy zmierzone RA/Dec, EQD dla układu 1 albo EQJ dla 2, do bazy
bieżącej klatki. Wiek liczony od średniej środków przedziałów odczytu obu osi.
To estymacja do 3 s. Podczas ruchu, parkowania, przy wyłączonym śledzeniu,
innym znanym tempie lub układzie pozostaje surowy pomiar horyzontalny.
Odchylenie osi przy tej samej epoce nie określa dokładności optycznej.
Okno czasu telefonu ±5 s, lokalizacja ±0,1° na oś. Wznowienie bieżącego czasu po
uśpieniu i ręczna synchronizacja. Bez zmiany zegara serwera.
Model symulatora bez refrakcji. Nie zweryfikowano modelu aberracji sterownika,
ruchów własnych ani rzeczywistej zgodności UTC OmniSim.

## GoTo

Siedem planet, Księżyc z paralaksą, cztery księżyce galileuszowe poza
modelowanym zakryciem i 16 z tabel JPL tylko w dostępnym okresie XII 2026 – I 2027.
Tabele nie modelują zakryć. Brak zastępowania planetą. Jednorazowe skierowanie,
bez zmiany tempa i bez pętli komend. Odczyt trackingrate opcjonalny.
Słońce wyłączone. Zachowane minimum 5° wysokości i 30° separacji od Słońca.
Fizyczne urządzenia wyłącznie w trybie odczytu. Nie łączyć symulatora ze sprzętem.

## Odbiór na Pixelu 8 – oczekuje

1. OmniSim 0.5.0, urządzenie 0, port 32323, Gdańsk 54,352 N 18,646 E, Local,
   bez refrakcji. Zsynchronizować zegary, nagrać równocześnie panel i telefon.
2. Kapella, śledzenie gwiazdowe, GoTo. Po ustaniu ruchu porównać przez 5 minut
   100°, 15,5°, 0,236°, 0,007°. Zapisać RA/Dec, wiek, zakres odchylenia i dryf.
   Zmiana zaznaczenia bez GoTo nie może przesunąć celownika.
3. Wyłączenie/włączenie śledzenia, Stop podczas ruchu, parkowanie, odparkowanie,
   utrata sieci, uśpienie, błędny adres, wykrywanie, test niezgodnego czasu i miejsca.
4. Powtórzyć na montażu azymutalnym i z ograniczonymi możliwościami.
   Sprawdzić dostępne nad horyzontem cele ruchome i odmowę dla Słońca.

## Kolejność po akceptacji

Porównać gałąź portalu z mobilną, przenieść wspólny silnik i katalog, zachować
lokalny transport teleskopu także dla laptopów. Sprawdzić korekty zdjęć i opisów,
CMS, indeksowanie Atlasu, mapy potomne GSC, odpowiedzi 5xx i pojedynczy page_view
po zgodzie. Dopiero po testach wdrożenie. Desktop, Play, EN i niespodzianka
urodzinowa tylko w WEB pozostają odłożone. Budżet 0 zł.
