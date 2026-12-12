import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";
import { cmsPrisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth/user";
import { canAccessCms, canCreateArticle, canPublishArticle } from "@/lib/auth/permissions";
import { ATLAS_DRAFT_PAGE_SIZE } from "@/lib/atlas/batch-publication";
import AtlasAdminList from "@/components/admin/AtlasAdminList";

const tabs = [
  { tab: "published", label: "Opublikowane", status: "PUBLISHED" },
  { tab: "draft", label: "Szkice", status: "DRAFT" },
  { tab: "review", label: "Do sprawdzenia", status: "REVIEW" },
] as const;

function atlasTabHref(tab: string, page = 1) {
  const params = new URLSearchParams({ status: tab });
  if (page > 1) params.set("page", String(page));
  return `/admin/atlas?${params}`;
}

export default async function AtlasAdminPage({ searchParams }: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const { user, authenticated } = await getAuthContext();
  if (!authenticated) redirect("/login");
  if (!user || !canAccessCms(user.role)) redirect("/");

  const params = await searchParams;
  const active = tabs.find(item => item.tab === params.status) ?? tabs[0];
  const requestedPage = Number(params.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100_000 ? requestedPage : 1;
  const entries = await cmsPrisma.atlasEntry.findMany({
    where: { status: active.status },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    select: { id: true, name: true, category: true, status: true, version: true },
    skip: (page - 1) * ATLAS_DRAFT_PAGE_SIZE,
    take: ATLAS_DRAFT_PAGE_SIZE + 1,
  }).catch(() => null);

  return <section className="space-y-5">
    <header className="cms-page-header flex flex-wrap items-center justify-between gap-4">
      <h1>Atlas kosmosu</h1>
      {canCreateArticle(user.role) && <Link className="cms-create-link inline-flex items-center gap-2 px-4 font-semibold" href="/admin/atlas/new">
        <Plus size={18} aria-hidden /> Nowy obiekt
      </Link>}
    </header>
    <nav aria-label="Status kart Atlasu" className="cms-atlas-tabs">
      {tabs.map(({ tab, label }) => <Link key={tab} href={atlasTabHref(tab)} aria-current={tab === active.tab ? "page" : undefined}>{label}</Link>)}
    </nav>
    {entries ? <AtlasAdminList key={`${active.tab}:${page}`} entries={entries.slice(0, ATLAS_DRAFT_PAGE_SIZE)}
      canBulkPublish={active.status === "DRAFT" && canPublishArticle(user.role)} />
      : <p role="status">Baza Atlasu jest niedostępna.</p>}
    {entries && (page > 1 || entries.length > ATLAS_DRAFT_PAGE_SIZE) && <nav aria-label="Strony kart Atlasu" className="cms-atlas-tabs">
      {page > 1 && <Link href={atlasTabHref(active.tab, page - 1)}>Poprzednia</Link>}
      <span>Strona {page}</span>
      {entries.length > ATLAS_DRAFT_PAGE_SIZE && <Link href={atlasTabHref(active.tab, page + 1)}>Następna</Link>}
    </nav>}
  </section>;
}
