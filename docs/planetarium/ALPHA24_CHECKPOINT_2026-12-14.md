# ALPHA.24 checkpoint — 2026-12-14

Isolated candidate branch: experiment/observatory-alpha24. Baseline ALPHA.23: e4c6976f860c15e8ea094126c27caba53b2d0b52. Latest tested code: dc1f1606b2579efd959680c1f443f4f19a2a72a4. Production, existing releases and API endpoints are not changed. Additional infrastructure spend: zero.

## Evidence
- APK ALPHA.23 integrity and public signer verification: Actions 49406751831. SHA-256 APK 88fa9a9f1b7f4de04f2736fac65628fe04d464172af5e2bd41d04ffe4221df90; SHA-256 signer 7afe94ea4a753afcf55f218f57ecdc237d812a6fb05966da225b6ff954052b00. DN CN=WSS Observatory, O=Web Space Station; v2/v3 verified. Private key not recovered. Find existing secure signing environment, compare certificate before release; do not generate replacement or disclose secrets.
- Candidate CI 49409513981: npm ci, type-check, test:observatory-all, observer-time tests all passed.
- GeoNames generation 49407504691 and alias generation 49408884375: 172403 places, 3022 Poland, 246 country/territory codes, 420967 Latin-script alternate names; attribution CC BY 4.0. Sharded data; local integrity/cross-reference tests passed. Raw dataset plus aliases 32619382 bytes. APK size not measured.

## Plan status
1,2,9: gallery and responsive layout code improved; real-browser/mobile regression and visual acceptance pending.
3: prioritize published editorial descriptions and test same-ID updates; production end-to-end synchronization and full content cleanup pending.
4: real 500000-star verified catalogue pending.
5: 500 verified objects with photos pending.
6: full Polish/English interface and content pending.
7: own fixed coordinates, comet/asteroid orbital elements, satellite TLE, local JSON import/export pending.
8: GeoNames attribution documented; comprehensive existing/new asset/dependency license audit pending.
10: canonical Atlas link and no-card fallback implemented; actual production ISS mapping and published card check pending. Do not change API host.
11,12: explicit initial location picker, GPS consent, manual city and coordinate selection, persisted selection/favorites, optional active GPS refresh, local time and DST handling integrated; legacy implicit Gdansk default not silently migrated. GPS uses confirmed device timezone or explicit chosen timezone, not a geographic boundary lookup. Android asset bundling configured but not built/tested; real device permission/refresh and full PWA offline tests pending. No background GPS.
 
## Release gates
Complete remaining requirements, validate scientific accuracy and licenses, test actual mobile and web UI (including offline and both hemispheres), preserve package identifier and prior data, build candidate and compare signing certificate with ALPHA.23 before publishing. No ALPHA.24 APK or release has been created. Do not merge to production or upload incomplete candidate as finished ALPHA.24. Keep all infrastructure on existing free plans.
