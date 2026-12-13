import assert from "node:assert/strict";
import { describe, it } from "node:test";
import robots from "@/app/robots";
import { SEO_NOINDEX_FOLLOW } from "@/lib/seo/metadata";
import { resolvePageOgImage } from "@/lib/seo/page-og-registry";
import {
  SEO_NOINDEX_PUBLIC_PATHS,
  SEO_SITEMAP_PATHS,
} from "@/lib/seo/public-routes";
import { buildSitemapIndexLocations } from "@/lib/seo/sitemap-builders";
import { getInteractiveTool } from "@/lib/seo/interactive-tools";
import { buildToolPageMetadata } from "@/lib/seo/tool-metadata";

describe("discovery SEO smoke", () => {
  it("sitemap index lists pages, articles, news and Atlas", () => {
    const locations = buildSitemapIndexLocations();
    assert.deepEqual(locations.map(url => new URL(url).pathname).sort(), [
      "/sitemaps/articles.xml", "/sitemaps/atlas.xml", "/sitemaps/news.xml", "/sitemaps/pages.xml",
    ]);
    for (const url of locations) {
      assert.doesNotMatch(url, /\/tag\//);
      assert.doesNotMatch(url, /\/feed/);
    }
  });

  it("SEO_SITEMAP_PATHS excludes noindex pages and legacy redirects", () => {
    for (const path of SEO_SITEMAP_PATHS) {
      assert.doesNotMatch(path, /^\/tag\//);
      assert.doesNotMatch(path, /^\/feed/);
      assert.notEqual(path, "/rss");
      assert.notEqual(path, "/kalendarz");
    }
    assert.ok(SEO_SITEMAP_PATHS.includes("/starty"));
    assert.ok(SEO_SITEMAP_PATHS.includes("/aktualnosci"));
    assert.ok(SEO_SITEMAP_PATHS.includes("/mapa"));
    assert.ok(!SEO_SITEMAP_PATHS.includes("/sledziss"));
    assert.ok(!SEO_SITEMAP_PATHS.includes("/iss-tracker"));
  });

  it("robots disallows tag and feed paths", () => {
    const rules = robots().rules;
    const rule = Array.isArray(rules) ? rules[0] : rules;
    const rawDisallow = rule?.disallow ?? [];
    const blocked = (Array.isArray(rawDisallow) ? rawDisallow : [rawDisallow]).filter(
      (entry): entry is string => typeof entry === "string",
    );
    assert.ok(blocked.some((entry) => entry.includes("/tag/")));
    assert.ok(blocked.some((entry) => entry.includes("/feed/")));
    assert.ok(blocked.some((entry) => entry.includes("/search")));
  });

  it("keeps public tools indexable when restricted database permissions are enabled", () => {
    const tool = getInteractiveTool("iss-tracker");
    const canonical = buildToolPageMetadata(tool).alternates?.canonical;
    assert.equal(new URL(String(canonical)).pathname, "/mapa");
    const before = process.env.WSS_CF_STAGING;
    try {
      process.env.WSS_CF_STAGING = "1";
      const metadata = buildToolPageMetadata(tool);
      assert.equal(metadata.alternates?.canonical, canonical);
      for (const id of ["iss-tracker", "aurora-terminal", "rocket-launches"] as const) {
        const toolMetadata = buildToolPageMetadata(getInteractiveTool(id));
        assert.deepEqual(toolMetadata.robots, { index: true, follow: true });
      }
    } finally {
      if (before === undefined) delete process.env.WSS_CF_STAGING;
      else process.env.WSS_CF_STAGING = before;
    }
  });

  it("utility paths are noindex candidates", () => {
    assert.ok(SEO_NOINDEX_PUBLIC_PATHS.includes("/search"));
    assert.deepEqual(SEO_NOINDEX_FOLLOW, { index: false, follow: true });
  });

  it("/starty has OG registry entry", () => {
    const og = resolvePageOgImage("/starty");
    assert.match(og.url, /^https?:\/\//);
    assert.ok(og.alt.length > 0);
  });
});
