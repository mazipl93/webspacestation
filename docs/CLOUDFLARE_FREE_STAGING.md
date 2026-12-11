# WSS Cloudflare Free staging (NOT production-ready)

Source: abc159e56510e4e731a161160a23e6bd67f03955. This branch combines the current portal with compatible dependencies from migration/cloudflare (20e7fc6). It does not merge old UI, retired-account changes or database models. Zero-cost requirement is mandatory. Workers Free, no R2, no billing subscriptions, no new payment method. No auto-deploy workflow and no domain routes. No paid image transformations. Supabase unchanged.

## Local verification first

```bash
npm ci --no-audit --no-fund
npm run type-check
npm run test:platform
npm run test:auth
npm run test:articles
WSS_CF_STAGING=1 VERCEL_ENV=preview npm run build:cloudflare
npm run check:cloudflare:bundle
npm run preview:cloudflare
```

Use a disposable local environment and test-only data/credentials at first. Do not commit .env files, database URLs or account tokens. Set public NEXT_PUBLIC variables at build, private credentials through secure runtime settings. Never run db:deploy, seed, write or cron against production for this test. Audit all direct PrismaClient constructions, connection lifecycle and raw SQL. Existing adapter copied from prior migration; not yet validated. Audit sharp/fs/Next server-only modules, image upload and native dependency bundling.

The initial static-assets incremental cache is READ-ONLY, and is suitable only to inspect a staged build; it is not an ISR solution for a news portal. Do not promote until publishing, cache invalidation and freshness are implemented/verified (consider Workers KV within Free hard limits or static rebuilds plus small uncached endpoints; do not cache authenticated pages). Static assets may have file-count and size limits: inspect generated .open-next/assets, split oversized images without destroying the original repository. Build with WSS_CF_STAGING=1 for noindex; remove staging-only noindex only at real production cutover. Keep preview private or use public published content only, test admin securely; confirm correct auth redirects and no private data exposure. No automatic crons or domain routing.

## Release gate

Verify Free plan on Cloudflare account. Test homepage, articles, Atlas, CMS, auth, ISS, aurora, launches, observing tool and SEO; inspect CPU per route (10 ms max on Workers Free), subrequests, errors and static asset sizes. Verify actual cache/ISR strategy, public content freshness, media rights and rollback. If full SSR exceeds hard free limits, create an explicitly limited static public edition while redesigning server paths; do not silently substitute or enable paid services. No DNS cutover without owner approval. Do not attach payment methods or enable R2, even if a free allowance exists.

Sources: https://developers.cloudflare.com/workers/platform/limits/ ; https://opennext.js.org/cloudflare/caching ; https://developers.cloudflare.com/changelog/post/2026-11-25-activate-pay-as-you-go-cli-mcp/ .
