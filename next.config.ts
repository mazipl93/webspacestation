import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  webpack(config, { isServer, webpack }) {
    if (!isServer) {
      // The client uses SGP4 in JavaScript. Satellite.js also exports optional
      // WASM runtimes which import Node worker modules even in a browser build.
      config.plugins.push(new webpack.NormalModuleReplacementPlugin(
        /^\.\/wasm\/index\.js$/,
        (resource: { context: string; request: string }) => {
          if (/[\\/]satellite\.js[\\/]dist$/.test(resource.context)) {
            resource.request = "data:text/javascript,export {}";
          }
        },
      ));
    }
    return config;
  },
  async headers() {
    // This release branch allows indexing ONLY on the canonical production host.
    // Keep operational staging guards independent of search-engine visibility.
    const robots = [{key:"X-Robots-Tag",value:"noindex, nofollow"}];
    if (process.env.VERCEL_ENV === "preview") return [{source:"/:path*",headers:robots}];
    return [
      {source:"/:path*",missing:[{type:"host" as const,value:"webspacestation\\.pl"}],headers:robots},
      ...["/admin/:path*","/api/:path*","/login","/obserwatorium"].map(source=>({source,headers:robots})),
    ];
  },
  async redirects() {
    return [
      // Only redirect the page itself. /planetarium/* contains assets used by installed APKs.
      { source: "/planetarium", destination: "/obserwatorium", permanent: true },
      { source: "/aplikacja", destination: "/apk", permanent: true },
      {
        source: "/index",
        destination: "/",
        permanent: true,
      },
      {
        source: "/ai",
        destination: "/technologie",
        permanent: true,
      },
      {
        source: "/ai/:path*",
        destination: "/technologie",
        permanent: true,
      },
      {
        source: "/popularnonaukowe",
        destination: "/nauka",
        permanent: true,
      },
      {
        source: "/popularnonaukowe/:path*",
        destination: "/nauka",
        permanent: true,
      },
      {
        source: "/wyjasniamy",
        destination: "/nauka",
        permanent: true,
      },
      {
        source: "/wyjasniamy/:path*",
        destination: "/nauka",
        permanent: true,
      },
      {
        source: "/wiedza",
        destination: "/nauka",
        permanent: true,
      },
      {
        source: "/wiedza/:path*",
        destination: "/nauka",
        permanent: true,
      },
      {
        source: "/rozrywka",
        destination: "/technologie",
        permanent: true,
      },
      {
        source: "/rozrywka/:path*",
        destination: "/technologie",
        permanent: true,
      },
      {
        source: "/kalendarz",
        destination: "/starty#harmonogram",
        permanent: true,
      },
      {
        source: "/isstracker",
        destination: "/mapa",
        permanent: true,
      },
      {
        source: "/iss-tracker",
        destination: "/mapa",
        permanent: true,
      },
    ];
  },
  images: {
    // Free Workers staging: use existing source images, not a metered image service.
    unoptimized: true,
    // Default imageSizes tops out at 384 — too small for retina card/thumb slots.
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 640, 828, 1080],
    remotePatterns: [
      // Supabase Storage (covers i media CMS) — serwowane bezpośrednio (unoptimized w CoverImage).
      { protocol: "https", hostname: "*.supabase.co" },
      // NASA — wiele subdomen (apod, images-assets, assets.science, www).
      { protocol: "https", hostname: "*.nasa.gov" },
      // ESA
      { protocol: "https", hostname: "*.esa.int" },
      // ESO
      { protocol: "https", hostname: "*.eso.org" },
      // YouTube thumbnails (VideoGrid)
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      // WordPress.com CDN — wspólny host dla wielu serwisów kosmicznych (Spaceflight Now, etc.)
      { protocol: "https", hostname: "*.wp.com" },
      // Unsplash (artykuły redakcyjne)
      { protocol: "https", hostname: "images.unsplash.com" },
      // Avatary użytkowników Supabase Auth
      { protocol: "https", hostname: "*.googleusercontent.com" },
      // Jeśli brakuje domeny: sprawdź Vercel → projekt → Logs → filtruj /_next/image
      // i dodaj tutaj zanim włączysz na produkcji.
    ],
  },
};

export default nextConfig;
