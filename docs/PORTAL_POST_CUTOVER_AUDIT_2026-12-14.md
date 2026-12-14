# Portal post-cutover audit — 2026-12-14

Scope: portal only. Android ALPHA.23 and all application branches/releases untouched.
Owner reports normal access after DNS propagation. Previous direct HTTPS test returned Cloudflare HTTP 200; Play formerly resolved old Vercel address. No DNS changes or Vercel reactivation.
Production baseline a83ddd858661606fe2c61c6c63770e935d6e68c9: Actions run 49158542372 successful (build and technical-host check, not canonical-domain acceptance).
Independent live audit runs on this isolated branch using standard GitHub-hosted runner in public repository, no deploy, no credentials, no paid resources. Tests read-only public pages, canonical and robots meta/headers, sitemaps, sample article/Atlas, redirects, assets, unauthenticated admin. It cannot confirm GA4 events, GSC ownership, WAF, mail records, actual UI, authenticated media uploads or resource utilization.
Next: examine audit result; reproduce failures before fixes, preserve intentional noindex /obserwatorium and technical host, keep existing staging for APK compatibility. Verify GSC/GA4 in authorized account (including build-time env and actual consent/measurement), Cloudflare SSL/mail/DNSSEC and metrics with owner. No production changes until evidence and safe review. Keep all existing data and avoid global Cache Everything.
