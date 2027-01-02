import type { Metadata } from "next";
import AppDownloadPage, { metadata as downloadMetadata } from "@/app/aplikacja/page";
import { getSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  ...downloadMetadata,
  openGraph: { title: downloadMetadata.title as string, description: downloadMetadata.description ?? undefined, url: "/apk", type: "website", locale: "pl_PL", images: ["/social/home.jpg"] },
  alternates: { canonical: getSiteUrl() + "/apk" },
};

export default AppDownloadPage;
