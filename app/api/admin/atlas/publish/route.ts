import { Prisma } from "@prisma/client";
import { requirePermission } from "@/lib/auth/guard";
import { canPublishArticle } from "@/lib/auth/permissions";
import { parseAtlasDraftSelection } from "@/lib/atlas/batch-publication";
import { revalidatePublishedAtlas } from "@/lib/atlas/revalidate";
import { AtlasBatchConflict, AtlasDraftValidationError, publishAtlasDrafts } from "@/lib/atlas/server";
import { jsonError } from "@/lib/server/http";

export async function POST(request: Request) {
  const guard = await requirePermission(canPublishArticle);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const selected = parseAtlasDraftSelection(body?.selected);
  if (!selected) return jsonError(400, "INVALID_SELECTION", "Zaznacz od 1 do 20 różnych szkiców.");

  let slugs: string[];
  try {
    slugs = await publishAtlasDrafts(selected, guard.user.id);
  } catch (error) {
    if (error instanceof AtlasBatchConflict ||
        (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code))) {
      return jsonError(409, "ATLAS_CHANGED", "Co najmniej jedna karta została zmieniona. Odśwież listę i spróbuj ponownie.");
    }
    if (error instanceof AtlasDraftValidationError) {
      return jsonError(422, "ATLAS_INVALID", error.message);
    }
    console.error("[atlas batch publish]", error);
    return jsonError(503, "ATLAS_STORAGE", "Nie udało się opublikować kart. Spróbuj ponownie.");
  }

  revalidatePublishedAtlas(slugs);
  return Response.json({ data: { published: slugs.length } });
}
