import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarDays, ClipboardCheck, FilePenLine, Globe2, Images, Newspaper, Plus } from "lucide-react";
import { CMS_ARTICLE_WHERE } from "@/lib/server/cms-article-visibility";
import type { ArticleStatus, Prisma } from "@prisma/client";
import { getAuthContext } from "@/lib/auth/user";
import { canAccessCms, canCreateArticle } from "@/lib/auth/permissions";
import { cmsPrisma } from "@/lib/prisma";

const queues = [
  { title: "Do sprawdzenia", status: "REVIEW", icon: ClipboardCheck, filter: "review", empty: "Brak tekstów czekających na sprawdzenie." },
  { title: "Szkice", status: "DRAFT", icon: FilePenLine, filter: "draft", empty: "Tutaj pojawi się pierwszy szkic redakcji." },
  { title: "Zaplanowane", status: "SCHEDULED", icon: CalendarDays, filter: "scheduled", empty: "Brak zaplanowanych publikacji." },
] as const;

async function getQueue(status: ArticleStatus) {
  const scheduled = status === "SCHEDULED";
  const where: Prisma.ArticleWhereInput = { ...CMS_ARTICLE_WHERE, status };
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
    <header className="cms-editorial-hero">
      <div>
        <h1>Biurko redakcyjne</h1>
        <p>Artykuły, Atlas kosmosu i materiały Web Space Station.</p>
      </div>
      <a className="cms-photo-credit" href="https://www.eso.org/public/images/eso1804a/">ESO/R. Colombari · CC BY 4.0</a>
    </header>
    <nav aria-label="Skróty redakcyjne" className="cms-action-grid">
      {[
        { href: canCreateArticle(user.role) ? "/admin/articles/new" : "/admin/articles", label: canCreateArticle(user.role) ? "Nowy artykuł" : "Artykuły", icon: canCreateArticle(user.role) ? Plus : Newspaper },
        { href: "/admin/atlas", label: "Atlas kosmosu", icon: Globe2 },
        { href: "/admin/media", label: "Biblioteka mediów", icon: Images },
        { href: "/admin/articles?filter=published", label: "Opublikowane", icon: Newspaper },
      ].map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="cms-action-tile">
        <Icon size={22} aria-hidden /><span>{label}</span><ArrowRight size={17} aria-hidden />
      </Link>)}
    </nav>
    <div className="cms-queue-grid grid gap-4 xl:grid-cols-3">{queues.map((queue, i) => <section key={queue.status} className="cms-queue flex flex-col rounded-xl border border-hairline bg-space-surface p-5">
      <div className="cms-queue-heading"><h2 className="flex items-center gap-2 text-xl font-semibold text-text-primary"><queue.icon size={19} aria-hidden />{queue.title}</h2><span className="cms-queue-count" title="Liczba pozycji w podglądzie">{lists[i].length}{lists[i].length === 5 ? "+" : ""}</span></div>
      {lists[i].length ? <ul className="mb-5 divide-y divide-hairline">{lists[i].map(article => <li key={article.id}>
        <Link href={`/admin/articles/${article.id}/edit`} className="block py-3 hover:underline"><strong className="block break-words text-sm text-text-primary">{article.title}</strong>
        <span className="mt-1 block text-xs text-text-secondary">{article.category.name} · {formatter.format(queue.status === "SCHEDULED" && article.publishAt ? article.publishAt : article.updatedAt)}</span></Link>
      </li>)}</ul> : <p className="mb-5 text-sm text-text-secondary">{queue.empty}</p>}
      <Link href={`/admin/articles?filter=${queue.filter}`} className="mt-auto border-t border-hairline pt-3 text-sm text-accent-blue">Pełna lista</Link>
    </section>)}</div>
    <nav aria-label="Pozostałe materiały" className="flex flex-wrap gap-5 text-sm text-text-secondary">
      <Link href="/admin/articles?filter=archive">Archiwum</Link>
    </nav>
  </div>;
}
