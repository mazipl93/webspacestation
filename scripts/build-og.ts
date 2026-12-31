import { mkdir, writeFile } from "node:fs/promises";
import { OG_PAGE_REGISTRY } from "../lib/seo/page-og-registry";
import { buildOgImage } from "../lib/seo/og-image-sharp";

async function generate() {
  await mkdir("public/social", { recursive: true });
  for (const entry of Object.values(OG_PAGE_REGISTRY)) {
    const bytes = await buildOgImage(entry, "jpeg");
    await writeFile("public/social/" + entry.id + ".jpg", bytes);
  }
}
generate().catch(error => { console.error(error); process.exitCode = 1; });
