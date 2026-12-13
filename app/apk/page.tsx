import type { Metadata } from "next";
import AppDownloadPage, { metadata as downloadMetadata } from "@/app/aplikacja/page";
import { getSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  ...downloadMetadata,
  alternates: { canonical: getSiteUrl() + "/apk" },
};

export default AppDownloadPage;
