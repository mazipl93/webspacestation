import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { getInteractiveTool } from "@/lib/seo/interactive-tools";
import { buildToolPageMetadata } from "@/lib/seo/tool-metadata";
import { buildInteractiveToolJsonLd } from "@/lib/seo/json-ld";

const TOOL = getInteractiveTool("aurora-terminal");

export const metadata: Metadata = buildToolPageMetadata(TOOL);

export default function AuroraLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd
        data={buildInteractiveToolJsonLd(TOOL, [
          { name: "Strona główna", path: "/" },
          { name: TOOL.headline, path: TOOL.path },
        ])}
      />
      {children}
    </>
  );
}
