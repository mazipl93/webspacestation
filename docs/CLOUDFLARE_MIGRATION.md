# WSS — Cloudflare migration (draft, not deployable yet)

Base: cms/atlas-editorial at 603421da8f85ea68233a8fc169a4c7b28b30d140. Cloudflare Worker: webspacestation. Keep Cloudflare Builds disabled until all checks pass. No production DNS changes, no database migrations/deletions or crons during preparation. Preserve admin@wss.space, Supabase Auth and CMS. Vercel remains production.

## Required before first deployment
- Install compatible pinned @opennextjs/cloudflare and wrangler; update and validate package-lock.json. Add OpenNext config using R2 incremental cache and explicit tag invalidation strategy tested against existing revalidateTag/revalidatePath calls.
- Inspect Prisma version, upgrade within v6 if required, replace native engine with engineType=client (6.19+) and supported pg driver adapter, validate pooled PostgreSQL access and runtime connection lifecycle. Evaluate Hyperdrive Free limits. Build must not write production data.
- Audit native sharp, fs, image upload and other Node-only paths; use Workers-compatible image delivery without paid image optimization by default. Keep existing photo URLs working. Use separate media R2 bucket; R2 requires billing setup and usage above free allowance may incur charges. Do not enable without owner approval.
- Create private R2 bucket wss-next-cache before deploying wrangler configuration. Cache data must not include admin pages, auth/session endpoints, private APIs or personalized responses. No public media in cache bucket.
- Configure server secrets through encrypted runtime settings; use public NEXT_PUBLIC variables at build where required. Never commit secrets; do not copy all Vercel secrets blindly. Restrict preview access or use non-sensitive test data. No production write tests.
- Disable public registration/accounts/likes/comments on this newer branch; preserve dedicated CMS login. Do not reuse the older Navbar blindly. Retire direct API access and public signup before deleting database objects; preserve administrator and editorial references.
- Verify exact branch, npm ci, typecheck, unit tests, OpenNext build and workerd preview. Validate public pages, existing article URLs, Atlas/CMS/media, admin authorization, cache hits and invalidation, ISS client-side calculations, sky day/night slider, external polling and CPU/request limits on Workers Free. Do not enable cron until cutover; protect scheduled endpoints.
- First deployment to workers.dev only, noindex or access restricted. Set production canonical URL only on actual public production. DNS cutover after owner approval and verified rollback. Keep Vercel available until stable, avoid duplicate scheduled jobs.

Initial public static asset cache header applies only to hashed Next.js assets. This is not a complete ISR setup. R2 bucket and secrets are not yet provisioned. Do not click Deploy until dependencies and configuration are complete.
