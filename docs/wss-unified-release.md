# WSS: unified release and Mission Control redesign
## Rules
- Work on experiment/atlas-observation-m31, preserve main and database; coordinate with ongoing atlas optimization.
- Keep canonical public paths /starty, /sledziss, /zorza, /mapa, /iss (editorial news); do not introduce duplicates or blanket redirects.
- New visual shell uses WSS palette and display typography. Preserve server-rendered educational/FAQ content, source links, related tools, and metadata. No mock live data.
- Archive production commit/rollback deployment before release; never delete existing article or atlas data or indexed URLs.
## Order
1. SEO audit: Atlas sitemap, true lastmod, canonical/OG for each card, JSON-LD, preview noindex, sitemap and internal-link tests; inspect Search Console before and after deployment. Shard Atlas sitemap before 50,000 URLs.
2. Launch desk: featured next mission, precise NET/status, chronological agenda, recent launches and related articles, optional filters and local countdown; no claims of live video without source. Preserve existing Launch Library 2 snapshot and links.
3. ISS: observation-first world map, coordinates/altitude/velocity and data timestamp; 3D only on demand; upcoming local visible passes with explicit location choice, source and uncertainty. Keep SGP4/TLE engine, N2YO fallback. Audit /mapa integration.
4. Aurora: observer-first NOAA forecast and conditions, optional location, OVATION map, Kp/Bz/solar wind, clouds and darkness separately, source time and no implied certainty. Advanced telemetry behind progressive disclosure; no automatic location prompts.
5. Shared API/cache layer: reuse ops snapshot and avoid browser fanout; rate limits, valid stale data, explicit degraded states, visibility-aware polling, no refresh storms. Complete Atlas migration only after CMS end-to-end gates.
6. Audit remaining legacy routes and styles, preserve features, measure mobile/desktop LCP/INP/CLS, network and API error rates. Check accessibility, keyboard, 404/redirects, article publication, admin, auth, analytics, live data outages. Compare before/after, deploy same domain only after gates. Keep rollback and archive old version rather than delete.

## Consolidated visual baseline
The approved visual reference is `experiment/atlas-dark-photographic` at `33172189`. The integration branch `experiment/atlas-observation-m31` now includes those homepage carousel and dark Atlas changes, with the paginated AtlasView reconciled rather than overwritten. All subsequent changes start from the integration branch HEAD; never restart from cms/atlas-editorial or a visual-only branch. Verify homepage carousel and Atlas landing together with CMS, map and sitemap smoke tests before promotion.

## ISS implementation
Independent /sledziss view: 2D equirectangular Blue Marble with SGP4 ground track, deferred 3D, explicit observer selection, predicted passes, metadata preserved. Homepage instrument links directly to /sledziss. Default observer passes cached 5 min; custom coordinates private, validated. Fixed local SGP4 scan stopping before filtering visible passes. Runtime and browser verification required.

## Revised ISS scope (owner decision)
One public ISS tracker, interactive Leaflet 2D on /mapa (existing canonical URL); /sledziss permanently redirects. No 3D in tracker. Old files kept until regression audit, not linked by new interface. Preserve launch-site layer and pass forecasts. Update sitemap and metadata; review remaining old internal links before release.

## Aurora implementation
/zorza replaced by independent observer desk: NOAA OVATION image, validated nullable Kp/RTSW readings, Kp forecast and history, optional city weather. Shared cached NOAA server endpoint (120 s); no automatic GPS or legacy terminal mounting. Advanced solar/X-ray/alert functions require parity audit before release. Legacy files retained in repository, not exposed by new route.

Homepage tool links stay same-origin even in offline preview. Preview may show unavailable data but must never silently open production legacy UI.

## Theme and homepage regression gates
Manual light/dark selection overrides prefers-color-scheme; explicit only-light/only-dark opts out of supported browser auto-darkening. Original paper panels remain paper in dark WSS; light WSS uses light reading surfaces and dark overlays only on actual photos and sky plots. Verify with browser emulation (OS dark + manual light, OS light + manual dark, reload, navigation, mobile) and real devices. Third-party forced-dark extensions may still override site CSS. Home photo viewer loads original only when opened; carousel mounts active/next large images, queue lazy loads. Next: browser regression and image/network measurements, then API consolidation and aurora feature parity; no production promotion yet.

Preview builds now emit X-Robots-Tag noindex, nofollow via Next headers (only VERCEL_ENV=preview). Legacy /isstracker and /iss-tracker redirect directly to /mapa rather than chaining through /sledziss; /kalendarz#harmonogram target restored via section id. Carousel retains previous slide for transition, active/next and previous only; measurement still required. Verify headers on preview and no accidental noindex on production before release.

## Solar telemetry parity
On-demand solar section on /zorza; independent server cache, long-band GOES 0.1–0.8 nm, recent flares, latest NOAA region report, raw dated bulletins, NASA SDO. Missing data stays null, no claim of active alerts from archived bulletins. No polling while closed or hidden. Runtime feed schema and browser audit remain release gates. Dst and advanced wind history still pending.

Verified live NOAA payload schemas from isolated sandbox: all four feeds returned HTTP 200; region rows use observed_date and number_spots, and xray-flares-7-day.json returns actual event history. Parsers updated to match.

## Homepage deduplication
Removed hidden legacy HomepageOpsStrip from homepage render tree and import. New instrument links and SkyPlanner remain. A single editorial section features newest article once, then a deduplicated chronological list with filters and show-more; no second feed. Legacy module kept pending dependency audit. No hidden 3D teaser is mounted on homepage.

## Batched performance update
StationHome now reads only the existing bounded article pool, not legacy CMS hero/week-topic queries. ISS page and API share a 15-second server cache; new 2D clients request only ground-track arrays, while the old default API shape remains for compatibility. Homepage and aurora share one allowlisted city-weather endpoint, cached 10 minutes, with unknown measurements as null and source date. Gaia/Horizons distinguish database failure (503) from unknown/disabled targets (404), both no-store. Added test:platform entrypoint for targeted regression tests. No DB migration, dependency deletion or production changes. Cross-instance JPL rate limiting, full browser audits and CMS migration remain pending.

## WSS independent observing engine — phase 1
Decision: no Stellarium integration; retain Aladin on object cards. Own WSS coordinate engine built around MIT Astronomy Engine, fixed Atlas ICRS coordinates precessed to equator of date, topocentric solar positions, geometric solar twilight, lunar illumination. Homepage uses one deferred observing section with interactive SVG hemisphere, city/time/equipment selector, seven-day cloud forecasts and heuristic 30-minute nightly recommendations; legacy weather widget detached. Published-only catalogue SQL projects small fields and limits to 240 candidates; existing conservative profiles for 10 objects, new fixed objects join automatically once CMS observing equipment + HTTPS source are configured. Explicit off excludes. No schema migration; immutable JSON revision stores observing profile. No unsupported visibility guarantees; light pollution, obstruction, optics, proper motion and full star/constellation catalogue remain future phases. No paid Stellarium dependency. Open-Meteo free endpoint is noncommercial; optional server OPEN_METEO_API_KEY routes to commercial customer endpoint. Review provider terms before commercial release. Separate /planetarium, advanced telescope simulator and own HiPS viewer are future work. Regression checks: date/DST, orientation, coordinate ranges, equipment, null weather and profile validation. Browser checks and scientific comparison against independent ephemerides remain mandatory.

## WSS Planetarium alpha
Added /planetarium as an independent noindex alpha route linked from homepage and discovery navigation. Reuses the same deferred observing engine, weather and published Atlas catalogue. Adds text search and per-object 15-minute altitude paths with twilight bands. Fixed-coordinate rotation is reused across objects per epoch. No new dependencies, no production DB changes, no claim of full star catalogue or telescope simulation. Keep alpha out of sitemap until browser, scientific and performance verification; add real star catalogue and constellation layer next.
