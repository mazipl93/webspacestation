# Observatory WEB ALPHA.30

Portal base cc0bbc5, shared engine and native packaging from 708e5ff. Keep the
portal API, 84 additions, CMS, deployment settings and routing from the portal.
The test Worker uses its own existing configuration and API. Do not copy its
wrangler.jsonc into production. No new APK or public release in this step.

Run npm ci, npm run prebuild, npm run type-check, npm run test:observatory-all,
node scripts/test-telescope.mjs and npm run build:cloudflare for a release.
The shared post-generation check compares both builds to ALPHA.30 star and
survey digests, including 661 pages, and 150 sorted optical calibrations. A
server catalogue update does not require changing the mobile baseline.
Three DR10 cards also have remote optical fields. Show one row while the
calibrated field is available and retain the local fallback. As of Dec 18,
150 base fields + 84 additions + 181 DR10 cards yield 412 distinct field IDs.
This is neither the number of published Atlas articles nor a count of all
astronomical aliases. Future native builds use webspacestation.pl. Installed
ALPHA.30 still uses the free staging API and must keep access to that endpoint.

WEB supports the offline simulator and manual LAN IPv4 for ASCOM Alpaca.
Browser permission, CORS and mixed content rules apply. No relay or UDP
discovery in the browser. Physical mounts are read-only. Simulator writes
require explicit simulator mode and the OmniSim device name rechecked before
each write. A name is not proof of hardware identity. Only use an isolated
simulator. Hiding the tab disconnects without issuing a stop.
Independent Pixel/OmniSim and desktop LAN tests are still pending. Do not
enable real motion or promote the branch until accepted.
