# Public observatory release gate

Working branch: experiment/observatory-2. Do not merge to main or bypass the protection of the full WSS preview until these gates pass.

1. Build the final branch once, including npm run type-check and npm run test:platform; review generated star asset counts and upstream hashes. No more per-file preview deployments.
2. Actual browser acceptance: desktop and phone, WebGL2 and fallback, 1.9 startup success and degraded modes, missing/slow textures, cookie overlay, search/keyboard, ground toggle, below-horizon tracking.
3. Scientific acceptance: compare native HiPS tile orientation with independent Aladin/IRSA coordinates at M42/M31/NGC 7000 and near poles and RA=0; check no mirrored axes, gaps, duplicated stars, texture seams or displaced labels. Compare ephemerides with independent reference. Check full FOV, mobile GPU memory, network limits, cache eviction and request failure.
4. Image rights: preserve source credit, external HiPS provider terms, OpenNGC and HYG dataset CC BY-SA, planet texture attribution, Aladin logo and LGPL notices. DSS2 has use restrictions; do not activate on an ad-supported public site without confirming terms. Curated Hubble images currently partial; do not label survey tiles as Hubble photos.
5. Public release: prefer the existing production /planetarium route after code review or an isolated observatory-only deployment on a dedicated hostname. Keep CMS and all previews protected; never disable authentication project-wide just to share a planetarium link. Audit public API response data and rate limits. Test as a logged-out user. Confirm custom domain DNS and ownership before configuring.
6. No paid plan upgrade or billing change without owner's explicit authorization. Vercel quota is a deployment constraint, not a reason to silently change providers.
7. Record final commit, tested devices, preview URL and explicit production approval.

## Codespaces beta sharing
GitHub port visibility can be changed to Public, but this exposes every route on the forwarded service. Keep the existing port 3000 private until a clean build and security review. Do not publish a development server containing production credentials. Prefer a separately deployed public planetarium route with protected CMS, or an isolated secret-free preview. See https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace . Codespaces stops when idle and public visibility is not permanent hosting.
