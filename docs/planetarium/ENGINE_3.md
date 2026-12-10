# WSS Observatory Engine 3.0 — alpha.1
## Goals
One astronomy/rendering core for web and future Capacitor Android/iOS. No host-specific API inside the engine. Keep ESO visuals and WCS; no payment gates. Production unaffected.
## Alpha.1
- Asset keys relative to configurable base; default /planetarium; configure NEXT_PUBLIC_OBSERVATORY_ASSET_BASE for Next.js builds (e.g. https://assets.webspacestation.pl/v1). The CDN must expose correct MIME types and CORS for WebGL and JSON. Future mobile shell calls configureAssetBase directly. No credentials in public variables. Atlas API is intentionally separate.
- Conservative spherical-cap spatial tree, lazy geometry, bounded optical queue, abort stale fetches, texture-level limits and LRU disposal of inactive plates. GPU memory budget is an estimate limited to optical plates, not total browser memory. Quality defaults: 64/128/256 MiB optical budget based on device; 1–3 concurrent jobs. Desktop 4096 when supported; conservative mobile 2048 unless >=6 GiB deviceMemory reported. Existing WCS geometry and shader preserved.
- Diagnostics in Help. Automated synthetic index and budget tests authored, actual device/render tests pending.
## Next gates
1. Run npm run type-check and npm run test:observatory-engine; test M42/M43 and rapid zoom/pan, verify cache plateaus after traversing fields. Test real Android/iOS WebViews. Check failed/aborted network requests, low-memory devices, context loss.
2. Versioned remote manifest and sharded catalogue; current JSON metadata remains bundled. Build self-hosted multilevel photographic tiles with source hashes, WCS and attribution; inventory and S3-compatible upload/sync with rollback. Separate sky-wide survey coverage and targeted plates. Do not copy restricted surveys.
3. Extend budget to HiPS IR, panorama, planets, stars; adaptive pixel ratio, KTX2 where appropriate, context restoration, frame-time instrumentation and device benchmarks. Existing IR remains external and separately managed.
4. Extract engine entrypoint and web-independent platform services; Capacitor native shells with sensor permissions, GPS, offline storage, lifecycle and actual device validation; not implemented yet.
5. Cloudflare R2/CDN staging and OpenNext compatibility checks for portal/CMS; no production DNS/hosting migration until verified. Public beta after licence audit and validation.

## Alpha.1 follow-up
- Progressive 512px preview before higher LOD, obsolete fetch cancellation, bounded retry delay after failed/timeout requests; pause drawing on lost WebGL context, resume on restore (Three.js handles context restoration, real loss tests pending).
- `npm run planetarium:inventory` generates public/planetarium/asset-inventory.json from prepared assets with relative keys, byte counts and SHA-256. `npm run planetarium:verify-assets` verifies an exact local copy. WSS_ASSET_ROOT can point to a downloaded staging copy. Preserve the generated manifest as part of the versioned release; this script does not upload data. Remote upload/sync and full remote verification remain to implement.

## Alpha.2
- UI: selection disabled on observation surface, editable inputs retain native text editing; optical status temporarily hidden while results are open; search layer above other controls.
- IR: keep WSS native HiPS renderer, not Aladin Lite. Current 2MASS preview still reads provider tiles; optional NEXT_PUBLIC_OBSERVATORY_IR_BASE points to an authorized HiPS mirror with identical directory structure. Do not copy/mirror data before source-specific licensing and hosting terms review. Profile-based bounded 512px tile cache/concurrency; optical cache released entering IR, preserving WCS/photo data on disk. Budget estimate excludes other GPU layers and transient allocations. No third-party iframe is used by the active UI. Legacy survey-frame files remain unused.
- Next: local optical tile pyramid (WCS mapping per tile, mip overlap/feather, bounded queue), immutable external manifest, inventory/remote sync, shared budget across panorama/planets/stars, real frame time & browser/phone tests, separate platform entrypoint for web/Capacitor. Maintain exact visual quality and no production deployment until validated.

## Alpha.3 — optical pyramid pilot
- Source-hash-matched local 2048/4096 pyramids, 512px interiors + 2px gutter, no source upscaling. Preparation: npm run planetarium:tiles after npm run planetarium:optical. Original image receipt hash must match. Existing 512/2048/4096 full photos remain as fallback; no tile generation on request.
- Same WCS triangle mesh used for preview and tiles, angular tile culling, full preview masked only where corresponding ready detail is rendered; no additive duplicate exposure. Select lower pyramid level when visible tile count is high. Tile pool reserves 30% of existing optical budget, shares concurrency limit and cancels stale requests. Tile texture mipmaps disabled in pilot; seam/quality/mobile verification pending. Base and tile budgets are estimates, not total GPU memory. Larger than 4K source levels not yet produced.
- Test fixtures cover image bounds, origin, source identity and narrow-field selection. Run npm run type-check and npm run test:observatory-engine; then generate tiles, refresh and check M42 with diagnostics. No tile files generated in assistant environment; no production deployment.

Tile footprint vectors are cached per mesh and pyramid level; camera updates only perform angular queries. Cache lifetime follows parent geometry. Tile requests timing out during decode enter the retry backoff.
