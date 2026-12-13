import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Read-only build-time cache. Staging only; do not promote as an ISR solution.
export default defineCloudflareConfig({incrementalCache:staticAssetsIncrementalCache,enableCacheInterception:false});
