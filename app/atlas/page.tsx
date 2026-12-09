import Link from "next/link";
import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { prisma } from "@/lib/prisma";
import { atlasSearchText } from "@/lib/atlas/server";
import { ATLAS_CATEGORIES } from "@/lib/atlas/editorial";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Katalog obiektów Atlasu Wszechświata",
  alternates: { canonical: "/atlas" },
};

export default async function AtlasCatalogue({ searchParams }: {searchParams: Promise<{q?:string}>}) {
  const query = (await searchParams).q;
  const raw = typeof query === "string" ? query.slice(0, 120) : "";
  const terms = atlasSearchText(raw).split(" ").filter(Boolean);
  const entries = await prisma.atlasEntry.findMany({
    where: { publishedRevision: { is: { AND: terms.map(term => ({ searchText: { contains: term } })) } } },
    orderBy: [{ category: "asc" }, { slug: "asc" }],
    select: { slug:true, category:true, publishedRevision: {select: {name:true}} },
    take: 100,
  }).catch(() => null);
  return <><Navbar/><main className="mx-auto min-h-screen max-w-5xl space-y-6 px-6 pb-6 pt-24 sm:px-12">
    <Link href="/atlas-kosmosu" className="underline">Atlas kosmosu</Link>
    <h1 className="text-4xl font-semibold">Katalog obiektów Atlasu</h1>
    <form className="flex flex-wrap gap-3" action="/atlas">
      <input name="q" type="search" defaultValue={raw} maxLength={120} className="min-w-0 grow rounded border border-white/25 px-3 py-2" aria-label="Nazwa lub oznaczenie katalogowe" placeholder="Nazwa lub oznaczenie, np. M31"/>
      <button className="rounded bg-white px-4 py-2 text-black">Szukaj</button>
    </form>
    {!entries ? <p>Katalog jest chwilowo niedostępny.</p> : !entries.length ? <p>{raw ? "Brak wyników." : "W katalogu nie ma jeszcze opublikowanych obiektów."}</p> :
      <ul className="space-y-4">{entries.map(entry => <li key={entry.slug}>
        <Link href={`/atlas/${entry.category}/${entry.slug}`} className="underline">{entry.publishedRevision?.name}</Link>
        <span className="ml-3 text-sm text-text-secondary">{ATLAS_CATEGORIES[entry.category as keyof typeof ATLAS_CATEGORIES]}</span>
      </li>)}</ul>}
  </main><Footer/></>;
}
