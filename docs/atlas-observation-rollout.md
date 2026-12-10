# Atlas: map configuration and performance rollout

## Stage 1 – editorial contract

- `AtlasDraft.observation` is optional, persisted inside immutable revision content. Absent = legacy compatibility fallback. Explicit `{kind:"off"}` = disabled, never fallback.
- `heroCrop` is optional; desktop and mobile focal points and zoom are bounded. The image itself is unchanged.
- Editor and batch import use the same server-side validation. Published cards and public APIs use the published revision, not the latest draft. No DB schema migration.
- Fixed targets use ICRS degrees; a source URL is required. SIMBAD Sesame resolution is authenticated and cached. Moving targets accept bounded numeric Horizons identifiers only. Gaia and Horizons endpoints take a published slug, not arbitrary catalogue coordinates.
- Legacy 33 fixed, 21 moving and ISS configurations remain available. Existing revisions are not modified in place.
- New objects have no map until a configuration is saved and published.

## Gates before production

1. Build/typecheck and unit tests. Verify editor save/reload/review/publish/restore, explicit disable, manual coordinates, resolver failure, fixed/moving map and full-screen on desktop/mobile.
2. Backfill existing cards by adding new immutable revisions through the normal workflow. Preserve existing published content and pending drafts; use a dry-run, check IDs/versions, verify counts. Do not write to the shared production database from a preview until the compatible release and rollback plan are agreed.
3. Remove legacy registries after verifying backfill and rollback compatibility.
4. Then optimize public read paths: index + bounded pagination, shared cached public projections, invalidate on publish only. Keep drafts and auth uncached. Do not cache DB failures as missing records.
5. External API cache and global rate limiting/single-flight. Keep stale timestamps and explicit degraded states. JPL requests must be serialized across server instances. Avoid unbounded user-supplied cache keys.
6. Responsive images/CDN and lazy interactive bundles. Measure baseline and compare p75 LCP/INP/CLS, payload, database requests and upstream requests before promoting. Validate SEO, accessibility and errors.
