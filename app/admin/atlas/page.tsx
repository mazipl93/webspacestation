import { redirect } from "next/navigation";
import Link from "next/link";
import { cmsPrisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth/user";
import { canAccessCms, canCreateArticle } from "@/lib/auth/permissions";
import { ATLAS_CATEGORIES } from "@/lib/atlas/editorial";

const statusNames = { DRAFT: "Szkic", REVIEW: "Do sprawdzenia", PUBLISHED: "Opublikowano" };

export default async function AtlasAdminPage() {
  const { user, authenticated } = await getAuthContext();
  if (!authenticated) redirect("/login");
  if (!user || !canAccessCms(user.role)) redirect("/");
  const entries = await cmsPrisma.atlasEntry.findMany({
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }], take: 100,
  }).catch(() => null);
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-semibold">Atlas</h1>
      {canCreateArticle(user?.role) && <Link className="rounded-md bg-accent-blue px-4 py-2 text-white" href="/admin/atlas/new">Nowy obiekt</Link>}
    </div>
    {!entries ? <p role="status">Baza Atlasu jest niedostępna.</p> : !entries.length ? <p>Dodaj pierwszy obiekt do Atlasu.</p> :
      <ul className="divide-y divide-white/15">{entries.map(entry =>
        <li key={entry.id}>
          <Link className="flex flex-wrap items-center justify-between gap-2 py-4 hover:underline" href={`/admin/atlas/${entry.id}`}>
            <span>{entry.name} <small className="ml-2 text-text-secondary">{ATLAS_CATEGORIES[entry.category as keyof typeof ATLAS_CATEGORIES]}</small></span>
            <span className="text-sm">{statusNames[entry.status]}</span>
          </Link>
        </li>)}</ul>}
  </section>;
}
