import { notFound, redirect } from "next/navigation";
import { cmsPrisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth/user";
import { canAccessCms, canPublishArticle } from "@/lib/auth/permissions";
import { parseAtlasDraft } from "@/lib/atlas/editorial";
import AtlasEditor from "@/components/admin/AtlasEditor";

export default async function EditAtlasPage({ params }: { params: Promise<{id:string}> }) {
  const { id } = await params;
  const { user, authenticated } = await getAuthContext();
  if (!authenticated) redirect("/login");
  if (!user || !canAccessCms(user.role)) redirect("/");
  const entry = await cmsPrisma.atlasEntry.findUnique({
    where: { id },
    include: { revisions: { orderBy: { number: "desc" }, take: 30 } },
  });
  const latest = entry?.revisions[0];
  if (!entry || !latest) notFound();
  const mayPublish = canPublishArticle(user?.role);
  const owned = !entry.publishedRevisionId && (await cmsPrisma.atlasRevision.findUnique({
    where: { entryId_number: { entryId: entry.id, number: 1 } }, select: { editorId: true },
  }))?.editorId === user?.id;
  return <AtlasEditor key={latest.id} initial={parseAtlasDraft(latest.content)} id={entry.id} version={entry.version}
    status={entry.status} mayPublish={mayPublish} readonly={!mayPublish && !(user?.role === "AUTHOR" && owned)}
    history={entry.revisions.map(({number,operation,createdAt}) => ({number,operation,date:createdAt.toISOString()}))}/>;
}
