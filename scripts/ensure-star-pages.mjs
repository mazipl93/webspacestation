if (process.env.CI === "true") {
  process.env.WSS_REQUIRE_HYG = "1";
  await import("./prepare-hyg-metadata.mjs");
  await import("./prepare-star-pages.mjs");
}
