import { redirect } from "next/navigation";
import MediaLibrary from "@/components/admin/MediaLibrary";
import PageHeader from "@/components/admin/PageHeader";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth/user";
import { canAccessCms, canCreateArticle } from "@/lib/auth/permissions";
import { getR2MediaStorage } from "@/lib/media/r2";

export default async function MediaPage() {
  const { user, authenticated } = await getAuthContext();
  if (!authenticated) redirect("/login");
  if (!user || !canAccessCms(user.role)) redirect("/");
  const items = await prisma.media.findMany({
    where: { objectKey: { not: null } },
    orderBy: { createdAt: "desc" }, take: 48,
    select: { id:true, url:true, caption:true, credit:true, license:true, sourceUrl:true },
  }).catch(() => null);
  const canUpload = canCreateArticle(user?.role);
  const connected = Boolean(getR2MediaStorage());

  return <div className="space-y-4">
    <PageHeader overline="Zasoby" title="Media" description="Zdjęcia artykułów i Atlasu w Cloudflare R2." />
    {!connected && <p role="status">Cloudflare R2 oczekuje na podłączenie.</p>}
    {items ? <MediaLibrary items={items} canUpload={canUpload && connected}/> : <p>Biblioteka mediów jest niedostępna.</p>}
  </div>;
}
