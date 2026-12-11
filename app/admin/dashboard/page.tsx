import Link from "next/link";
import { redirect } from "next/navigation";
import type { ArticleStatus, Prisma } from "@prisma/client";
import { getAuthContext } from "@/lib/auth/user";
import { canAccessCms, canCreateArticle } from "@/lib/auth/permissions";
import { cmsPrisma } from "@/lib/prisma";

const queues = [
  { title: "Do sprawdzenia", status: "REVIEW", filter: "review", empty: "Brak tekstów czekających na sprawdzenie." },
  { title: "Szkice", status: "DRAFT", filter: "draft", empty: "Tutaj pojawi się pierwszy szkic redakcji." },
  { title: "Zaplanowane", status: "SCHEDULED", filter: "scheduled", empty: "Brak zaplanowanych publikacji." },
] as const;

async function getQueue(status: ArticleStatus) {
  const scheduled = status === "SCHEDULED";
  const where: Prisma.ArticleWhereInput = { status, contentOrigin: { not: "RSS" } };
  return cmsPrisma.article.findMany({
    where,
    orderBy: scheduled ? { publishAt: "asc" } : { updatedAt: "desc" },
    take: 5,
    select: { id: true, title: true, publishAt: true, updatedAt: true, category: { select: { name: true } } },
  });
}

const formatter = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" });

export default async function DashboardPage() {
  const { user, authenticated } = await getAuthContext();
  if (!authenticated) redirect("/login");
  if (!user || !canAccessCms(user.role)) redirect("/");
  const lists = await Promise.all(queues.map(queue => getQueue(queue.status)));
  return <div className="space-y-7">
    <header className="cms-page-header flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
      <div><p className="mb-1 text-sm text-text-secondary">Redakcja WSS</p><h1 className="text-3xl font-semibold text-text-primary">Biurko redakcyjne</h1></div>
      {canCreateArticle(user.role) && <Link href="/admin/articles/new" className="rounded-lg bg-accent-blue px-5 py-3 text-sm font-semibold text-white">Nowy artykuł</Link>}
    </header>
    <div className="cms-queue-grid grid gap-4 xl:grid-cols-3">{queues.map((queue, i) => <section key={queue.status} className="cms-queue flex flex-col rounded-xl border border-hairline bg-space-surface p-5">
      <div className="cms-queue-heading"><h2 className="text-xl font-semibold text-text-primary">{queue.title}</h2><span className="cms-queue-count" title="Liczba pozycji w podglądzie">{lists[i].length}{lists[i].length === 5 ? "+" : ""}</span></div>
      {lists[i].length ? <ul className="mb-5 divide-y divide-hairline">{lists[i].map(article => <li key={article.id}>
        <Link href={`/admin/articles/${article.id}/edit`} className="block py-3 hover:underline"><strong className="block break-words text-sm text-text-primary">{article.title}</strong>
        <span className="mt-1 block text-xs text-text-secondary">{article.category.name} · {formatter.format(queue.status === "SCHEDULED" && article.publishAt ? article.publishAt : article.updatedAt)}</span></Link>
      </li>)}</ul> : <p className="mb-5 text-sm text-text-secondary">{queue.empty}</p>}
      <Link href={`/admin/articles?filter=${queue.filter}`} className="mt-auto border-t border-hairline pt-3 text-sm text-accent-blue">Pełna lista</Link>
    </section>)}</div>
    <nav aria-label="Pozostałe materiały" className="flex flex-wrap gap-5 text-sm text-text-secondary">
      <Link href="/admin/articles?filter=published">Opublikowane artykuły</Link>
      <Link href="/admin/articles?filter=archive">Archiwum</Link>
    </nav>
  </div>;
}
