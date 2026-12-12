import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { cmsPrisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth/user";
import { canAccessCms, canCreateArticle } from "@/lib/auth/permissions";
import { ATLAS_CATEGORIES, type AtlasCategory } from "@/lib/atlas/editorial";

const statusNames = { DRAFT: "Szkic", REVIEW: "Do sprawdzenia", PUBLISHED: "Opublikowano" };

export default async function AtlasAdminPage() {
  const { user, authenticated } = await getAuthContext();
  if (!authenticated) redirect("/login");
  if (!user || !canAccessCms(user.role)) redirect("/");
  const entries = await cmsPrisma.atlasEntry.findMany({
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    select: { id: true, name: true, category: true, status: true },
    take: 100,
  }).catch(() => null);

  return <section className="space-y-5">
    <header className="cms-page-header flex flex-wrap items-center justify-between gap-4">
      <h1>Atlas kosmosu</h1>
      {canCreateArticle(user.role) && <Link className="cms-create-link inline-flex items-center gap-2 px-4 font-semibold" href="/admin/atlas/new">
        <Plus size={18} aria-hidden /> Nowy obiekt
      </Link>}
    </header>
    {!entries ? <p role="status">Baza Atlasu jest niedostępna.</p> : !entries.length ? <p>Dodaj pierwszy obiekt do Atlasu.</p> :
      <ul className="cms-atlas-list">{entries.map(entry =>
        <li key={entry.id}>
          <Link className="cms-atlas-link" href={`/admin/atlas/${entry.id}`}>
            <span className="min-w-0 flex-1 break-words">{entry.name}<small>{ATLAS_CATEGORIES[entry.category as AtlasCategory]}</small></span>
            <span className="cms-atlas-status" data-cms-status={entry.status}>{statusNames[entry.status]}</span>
            <ArrowRight size={17} aria-hidden />
          </Link>
        </li>)}</ul>}
  </section>;
}
