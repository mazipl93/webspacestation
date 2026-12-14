# ALPHA.24 checkpoint — 2026-12-15

Candidate branch only: experiment/observatory-alpha24. No production deployment, release upload, paid resource, or private signing key access. ALPHA.23 remains unchanged.

## Verified evidence
- 500,000 actual catalogue records: 117,929 HYG v41 + 382,071 Tycho-2; complete page digest and identifier checks. CI 49414918117: 103 Observatory tests + 5 observer-time tests passed; later CI 49416886389 also succeeded after UI and survey integration.
- 172,403 GeoNames places (3,022 Poland), 420,967 alternative names, 246 country/territory codes. Explicit initial observer selection, foreground-only opt-in GPS, local IANA time and DST.
- Private fixed and moving targets: local CRUD, JSON exchange, TLE/SGP4 and limited two-body minor-body models. No precise pointing guarantee or remote data upload.
- DR10 snapshot run 49415456141: 181 real JPEG images retained with exact coordinates, attribution and SHA-256, 6,442,385 bytes. Source HTTP 429 prevented full target; future collector stops on rate limiting. Hubble archive index attempt 49417188852 yielded zero valid candidates, not counted.
- Strict compact pack run 49417436026 at c2b074a: verified original APK inventory (1,159 files), restored 464 unchanged visual assets, 150/150 calibrated base fields, 1,950 candidate files, 138,963,075 bytes (133 MiB). Inventory verified twice. This is not a native APK.
- Base certificate SHA-256 7afe94ea4a753afcf55f218f57ecdc237d812a6fb05966da225b6ff954052b00. Local signing helper refuses a mismatched certificate; no password or private key in repo. Native unsigned build run 49417716528 was in progress at checkpoint. New test run 49417851678 was in progress at checkpoint.

## Remaining release gates
1. Complete target of 500 distinct photo objects. 150 base fields + 181 new local survey cards = 331 bundled photo entries; 73 additional server-side Hubble records exist in source but are not included in that local count and their current production delivery was not tested. No fabricated or duplicated images.
2. Finish bilingual UI review and all editorial translations. English selection and substantial local UI/notes exist; original-language published Atlas content is not falsely marked translated.
3. Full asset/dependency licence review, actual visual browser/mobile tests, physical GPS and offline PWA checks; confirm production catalogue synchronization and Atlas links. Do not change API origin or production on an unverified candidate.
4. Verify native unsigned build, real Android installation/performance and the original private key locally. Only then publish a signed APK with existing package pl.webspacestation.observatory, versionCode 17 and versionName 3.0-alpha.24.

Never label an incomplete build as a final ALPHA.24. Never generate a replacement signing key to force compatibility. All work remains isolated and zero additional infrastructure cost.
