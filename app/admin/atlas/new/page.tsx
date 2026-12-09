import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/user";
import { canCreateArticle } from "@/lib/auth/permissions";
import AtlasEditor from "@/components/admin/AtlasEditor";

export default async function NewAtlasPage() {
  const { user } = await getAuthContext();
  if (!canCreateArticle(user?.role)) redirect("/admin/atlas");
  return <AtlasEditor/>;
}
