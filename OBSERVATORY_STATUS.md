# Observatory status — development branch

Branch: `experiment/planetarium-3d`. Production/main untouched.

- 0.6: READY, commit f3e0c5d, https://wss-px3coei0w-mazipl93s-projects.vercel.app/planetarium
- 0.7: READY, commit 285b767, https://wss-7h8jz68yo-mazipl93s-projects.vercel.app/planetarium. 41,487 HYG stars.
- 0.8: READY, commit 5ad693e, https://wss-q1pbv0gj6-mazipl93s-projects.vercel.app/planetarium; 88 figures and Polish label anchors, 743 line segments, full license. Data validation passed in conversion; platform test run, Vercel deployment and real WebGL/mobile acceptance not yet confirmed at commit time. See Vercel deployment for this branch/commit.

- 0.9: code in the commit containing this document; atmospheric and lunar glow, Bortle-like presets, star visibility, procedural landscape and flat mode. Build and visual acceptance pending. Photographic landscape remains outstanding.

Next: verify 0.9 preview and tests, full Messier catalogue and photographic object cards, solar system detail, Atlas integration, observation tools, optimization and portal integration. Outstanding: Milky Way orientation visual check, frame rate on actual devices, horizon behavior, proper motion, dependency security audit. Never merge before acceptance.

See docs/planetarium/README.md for history and scientific limitations.

- 1.0-alpha: 110 Messier catalogue entries and four Hubble photo cards; build, visual checks, photo loading and platform tests pending. 0.9 preview: https://wss-5i52lkat8-mazipl93s-projects.vercel.app/planetarium (build not confirmed at commit time).

- 0.9: READY, 7344e9d, https://wss-5i52lkat8-mazipl93s-projects.vercel.app/planetarium.
- 1.0-alpha: READY, dcb823a, https://wss-fwl3sbadi-mazipl93s-projects.vercel.app/planetarium.
- 1.1: photographic 4K Milky Way, CC0 field panorama, subpixel star PSF, adaptive resolution. Build and visual acceptance pending; source generation logs required. No main/production changes.

- 1.1: READY, 621ed4d, https://wss-j7jjsai1a-mazipl93s-projects.vercel.app/planetarium. User screenshots show block-like Milky Way processing artifacts and faint star points.
- 1.1.1: corrective processing and revised star contrast; build and user visual check pending.

- 1.3: catalogue star picking, live coordinates, magnitude, HYG metadata build, revised star PSF and full catalogue load, label collision suppression, brighter sky/land. Build and visual acceptance pending; metadata match count pending. New Milky Way survey and true skyline mask still outstanding.

- 1.5: NASA Deep Star Maps 2020 Gaia background, 4K+8K, masked Stara Lesna landscape and depth occlusion for sky/objects, corrected catalogue tests. Build and visual acceptance pending. Full external catalogue search, complete DSO photographs, rise/set panel and Atlas enrichment remain open.

- 1.3 READY, a445df8, https://wss-l4l4wn4ck-mazipl93s-projects.vercel.app/planetarium; Vercel verified 41,487/41,487 HYG metadata matches.
- 1.6: object panel with catalogue IDs, search HIP/HD/HR/HYG, coordinates, distance when available, approximate rise/set, stable star tracking, scrollable panel. Build, visual and tests pending. DSO cards remain partial.

- 1.6.2: READY, b968e55, https://wss-3h2ts6rx7-mazipl93s-projects.vercel.app/planetarium. User verified photographic terrain and improved sky; seam at south still visible.
- 1.7: wrapped longitude texture gradients, additional Solar System Scope 2K maps, finer planet meshes, 0.001° telescope FOV. Build and visual confirmation pending.
- 1.8/1.9: resource-counted startup with existing WSS mark, waits for complete catalogue/Atlas response/texture manager and first rendered frame; explicit degraded mode and retry. New WSS instrument UI using existing Oswald/Geist fonts. Build, visual/mobile and full platform test acceptance pending. Gaia 8K is finite survey resolution, not unlimited photographic zoom; 4 existing Messier photo cards only. No production changes.

- 1.10 work branch: archive HiPS explorer opened from current sky centre or fixed selected object; isolated Aladin Lite iframe, 2MASS/AllWISE mirrors, all 110 Messier pointings; lazy OpenNGC build-derived catalogue search and Atlas backlink when available. External survey tiles remain progressive after first view; 1.9 local simulation startup unaffected. NOT native horizon projection integration, NOT individual curated Hubble photographs for all M objects, NOT verified in WebGL or built yet. Public release blocked by deploy quota and need for browser/security/license review. No production changes.

- OpenNGC snapshot verified directly from upstream blob dd6ee59f1520e1afa30658297429cb2e7e095ede; 13970 source rows, 12945 valid unique entries committed locally. No build-time network required for NGC. NGC/IC identifier search also added to main horizon viewer, inserting only the chosen object into the active model (not all 12945 entries each frame). Browser and typecheck pending.

- 1.12: experimental native equatorial HEALPix tile meshes on the existing Three.js sky, 2MASS and AllWISE, camera-dependent LOD, parent fallback, 6 in-flight requests and bounded cache; separate Aladin mode retained. Ground clipping and existing object positions maintained. Source order and pixel orientation MUST be verified against independent sky references in actual browser. No claim of verified native rendering yet. No production changes.

- 1.13: build-time HYG supplemental catalogue (8 < V <= 12) generated from already pinned v41 source with metadata and identifiers. All local star tiers loaded before startup completes, failure degrades explicitly. Exact count and generated-file validation pending build. Rendering limit extends to 12.2 mag at narrow fields. No claim that all photographic HiPS sources are identified by HYG.

- 1.13.1: user reported frozen/red native HiPS view after opening M44. Native 3D survey control temporarily disabled; retain engine for isolated testing, not public UI. Restore standard object centering/zoom without altering atmosphere. Archive survey is separate and underlying instrument inert while open. Original WSS wordmark retained. Cause of UI freeze not confirmed by profiling; native tile performance/orientation and optical survey remain open. No Vercel deployment requested.

- 2.0 beta: re-enable native IR after user's successful visual toggle test; no atmosphere, ground, camera or time reset on toggle. Remove Aladin UI entrypoints; optical detail uses Pan-STARRS1 i/r/g HiPS at FOV <= 8° (night, declination >= -29°), with natural fallback. Archive imagery is not naked-eye visibility. Bounded queue, cancellable fetch, 4 concurrent requests, bitmap disposal and selection memoization. Pan-STARRS URL identified in CDS registry but endpoint availability/CORS and optical appearance not verified; coverage south of -30° remains missing. Do not treat as public release. No deploy.

- 2.0 beta.2: user screenshots confirmed 117,929 stars, native 2MASS switching, and Pan-STARRS loading at M42 with severe saturation/color and coarse background artifacts. Fade coarse panorama at small FOV, draw survey ancestors/children opaque in order instead of alpha stacking, use a display-only optical black point and gentler saturation curve, increase LOD tile allowance and skip very coarse requests, suppress duplicate catalog stars while survey tiles visible. Actual mode reported in UI; Atlas offline notice separated. These changes do not reconstruct saturated source data or prove improved appearance; browser retest required. High-quality astrometrically registered optical mosaics and missing southern coverage still outstanding.

- 2.0 beta.3: local optical pilot M42/M1/M8/M20, ESO image centre/FOV/PA metadata and full credit checked; three WebP levels generated in public/planetarium/optical from publication JPEG, download at setup/build only, browser reads same-origin assets. Automatic tangent-plane mesh, edge feather, night visibility, LOD; IR stays independent. Remote PS1 is not used by default. Local binary textures not yet generated or committed; run npm run planetarium:optical in Codespaces. Approximate plate placement not FITS WCS calibrated; validate against stars, image source dimensions and actual browser appearance before public release. No deploy. 

- 2.0 beta.4: observation-first mobile dock (search, object, tools, clock, clean view), collapsible object information retaining selection, clean view on desktop and mobile, explicit restore button and Escape, safe-area padding, 44px main touch controls. M42/M43 SIMBAD ICRS centres updated; fixed-object marker projection in planetarium now uses same geometric J2000 basis as optical textures (planner rise/set unchanged). User screenshot shows ESO plate contains both M42 and M43; precise visual registration still needs retest; no full WCS solve. No Vercel deploy. Mobile code needs real device testing.

- 2.0 beta.5: 10 local optical fields (six new M16/M17/M27/M78/M83/M104); publisher RA/Dec, angular FOV and north position angle recorded. Added optional local Python AVM/WCS extraction and independently solved WCS pathway with solve-field indexes. Renderer uses SHA-matched 169-vector WCS mesh if available, otherwise clearly marks approximate placement. Calibration NOT run in assistant environment (no source JPEG network access or Codespace shell); M42/M43 visual registration still unverified. Run preparation and calibration in Codespace, then independently solve when AVM is missing or inaccurate. No deploy/public port changes.

- Engine 3.0 alpha.1: configurable asset resolver, spatial index, lazy optical geometry, bounded optical requests and estimated texture budget, LRU disposal, diagnostics and synthetic tests. No production deploy. Manifest still bundled; IR and other layers not yet covered by shared memory limits. Tests not executed in Codespace. See docs/planetarium/ENGINE_3.md.

- Engine alpha.1 follow-up: progressive LOD preview, timeout backoff, WebGL context pause/resume handlers, SHA-256 asset inventory generation and verification. Browser and type checks pending.

- Engine 3.0 alpha.2: no accidental text/image selection, search priority over optical detail panel, native IR profile-based tile pool and optical release on IR switch, configurable future IR mirror. Tests authored, not executed. External 2MASS remains preview, not mirrored or cleared for redistribution.

- Engine alpha.3: source-verified local 512px tiles with gutters at 2K/4K, preview fallback, WCS-preserving detail overlay/masking, angular tile culling, bounded memory/requests, diagnostics and tests authored. Need generate files and validate in Codespaces; no production changes.

- Engine alpha.4: runtime external optical catalogue with schema validation, receipt hash binding and bundled fallback, deterministic release preparation and strict staging, local/remote SHA-256 verification; no R2 upload or execution in Codespaces. Next shared GPU budgeting and performance instrumentation.

- Engine alpha.5: coordinated device resource envelopes, single primary panorama with serial fallback, lazy bounded planet maps, framebuffer adaptive scale and active-frame/CPU diagnostics. Estimated accounting, not measured VRAM; star streaming and full stress tests pending. No production deploy.

- Engine alpha.6: spatial HYG deep star page generator, versioned manifest, bounded cache/queue, shared shader and per-page GPU buffers, visibility/magnitude queries, picking and release staging. Existing ~118k catalogue only; new millions not imported. Tests authored, pending Codespaces execution.

- Engine alpha.7: lossless fixed-point binary HYG pages with JSON fallback and schema 1 compatibility; OpenNGC cone discovery in Help; Gaia native source-record adapter only, no import. Tests written, execution and actual binary generation pending. Next platform separation and validation.

- Engine alpha.8: typed public DOM/WebGL engine entry, instance platform adapter/asset transport, shared catalogue loading, web shell integration, background suspend and resume, lifecycle cleanup. Native apps/offline cache and real-device validation not yet implemented. Tests authored, pending execution; no production changes.

- Engine alpha.9: startup visibility/teardown fixes, retryable planet map errors, standalone engine laboratory and integration checks. Added npm run observatory:check / observatory:lab. Real compilation, browser and leak measurements still pending; no production changes.

- Alpha.9.1: private forwarded-port catalogue authentication fix and more precise lab diagnostics; retest required. No production changes.

- Alpha.9.2: user confirmed core lab + context restoration. Optical test previously inconclusive; added dedicated visible M42 and tile checks, source decode and diagnostics. Actual IR not tested. No production changes.

- Alpha.10: alpha.9.2 browser test passed for M42, tiles, star streaming and WebGL recovery (284 MiB estimated peak). Added live 2MASS IR + five-round resource test and IR retry diagnostics. Extended test pending.

- 2026-12-10: user-run ALPHA.10 browser integration + live IR and five-round resource test PASSED at commit 30eec9a. 117,929 catalogue stars; 10 declared WCS/pyramids; M42 decoded and 4 active detail tiles; live 2MASS activated, optical cache released, IR pool emptied on return; estimated peak 326 MiB, settled samples 324/325/325/325/325 MiB. Earlier alpha.9.2 WebGL restore passed. Detailed evidence: docs/planetarium/VALIDATION_ALPHA10.md. Desktop baseline accepted; compiler/full unit suite, actual phones, extended soak and visual astrometric review still outstanding. Next: independent mobile shell and native bridge, separate from portal production.

- Alpha.11: independent touch-first mobile browser shell, port 3002, shared engine, GPS on demand/manual location, search, time, settings and picking, touch tests. Native wrappers/offline/real-device validation remain pending. No production changes.

- Alpha.12: standalone browser mobile confirmed by user. Isolated Capacitor 8 Android project generator, verified local asset packaging, native location and lifecycle bridge, optional Gradle debug APK command. No APK actually built yet; requires SDK/JDK and real Android verification. No production changes.

- ALPHA.12 user reported APK installed and working. ALPHA.12.1 switches standalone and Android to shared real Planetarium3D React UI/CSS, logo/startup, local fonts, native GPS and lifecycle; increments Android versionCode 2. Build and device review pending. In-app release updater remains next task; no public update endpoint. No production deployment.

- ALPHA.13: native-first navigation, hierarchical settings, direct object actions, search suggestions, current-time startup, full-screen control removed only from standalone; Android versionCode 3. M31 photographic field queued for next library expansion. New UI needs device validation. No production deployment.

- Alpha.13.1: remove developer-facing labels/diagnostic UI and sparkle icon, main UI long-dash cleanup, second-resolution time sheet, DST checks, panel entrance animations, reduced motion; Android versionCode 4. User-facing release audit remains required; lab/tests kept internal. Build/device verification pending.
