import { cache } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { prisma } from "@/lib/prisma";
import CoverImage from "@/components/article/CoverImage";
import { ATLAS_CATEGORIES, parseAtlasDraft } from "@/lib/atlas/editorial";

export const dynamic = "force-dynamic";
type Props = {params: Promise<{category:string; slug:string}>};

const getPublished = cache(async (category: string, slug: string) => {
  const entry = await prisma.atlasEntry.findUnique({ where: { slug }, select: {
    category:true, publishedRevision: { select:{content:true,createdAt:true,measurements:true} },
  }}).catch(() => null);
  if (!entry?.publishedRevision || entry.category !== category) return null;
  return { draft: parseAtlasDraft(entry.publishedRevision.content), revision: entry.publishedRevision };
});

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {category,slug}=await params;
  const found=await getPublished(category,slug);
  return found ? { title: found.draft.name, description: found.draft.summary, alternates:{canonical:`/atlas/${category}/${slug}`} } : {};
}

export default async function AtlasObjectPage({params}: Props) {
  const {category,slug}=await params;
  const found=await getPublished(category,slug);
  if (!found) notFound();
  const {draft,revision}=found;
  return <><Navbar/><main className="mx-auto min-h-screen max-w-5xl space-y-6 px-6 pb-6 pt-24 sm:px-12">
    <Link className="underline" href="/atlas">Katalog Atlasu</Link>
    <div><p>{ATLAS_CATEGORIES[draft.category]}</p><h1 className="text-4xl font-semibold">{draft.name}</h1><p>{draft.aliases.join(" · ")}</p></div>
    {draft.image && <figure>
      <div className="relative aspect-video"><CoverImage fill sizes="100vw" className="object-contain" src={draft.image.url} alt={draft.name} suppressFallback/></div>
      <figcaption className="mt-2 text-sm"><a className="underline" href={draft.image.sourceUrl}>{draft.image.credit}</a> · {draft.image.license}</figcaption>
    </figure>}
    <p>{draft.summary}</p>
    <dl className="grid gap-4 sm:grid-cols-2">{revision.measurements.map(row => <div key={row.id} className="border-t border-white/20 pt-3">
      <dt>{row.parameter}</dt>
      <dd className="text-xl font-semibold">{row.value === null ? "Nie ustalono" : `${row.value.toLocaleString("pl-PL")} ${row.unit}`}</dd>
      {(row.uncertaintyLow !== null || row.uncertaintyHigh !== null) && <dd className="text-sm">Niepewność {row.uncertaintyLow === null ? "" : `−${row.uncertaintyLow.toLocaleString("pl-PL")}`} {row.uncertaintyHigh === null ? "" : `+${row.uncertaintyHigh.toLocaleString("pl-PL")}`} {row.unit}</dd>}
      {row.qualification && <dd className="text-sm">{row.qualification}</dd>}
      {row.sourceUrl && <dd><a className="text-sm underline" href={row.sourceUrl}>Źródło pomiaru</a></dd>}
    </div>)}</dl>
    {draft.body && <section><h2 className="mb-3 text-2xl">O obiekcie</h2><p className="whitespace-pre-wrap">{draft.body}</p></section>}
    <section><h2 className="mb-3 text-2xl">Źródła</h2><ul className="space-y-2">{draft.sources.map((source,index) => <li key={index}><a className="underline" href={source.url}>{source.label}</a></li>)}</ul></section>
    <p className="text-sm">Aktualizacja {revision.createdAt.toLocaleDateString("pl-PL", {timeZone:"Europe/Warsaw"})}</p>
  </main><Footer/></>;
}
