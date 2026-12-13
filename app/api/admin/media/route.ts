import { requirePermission } from "@/lib/auth/guard";
import { canCreateArticle } from "@/lib/auth/permissions";
import { parseMediaMetadata } from "@/lib/media/r2";
import { cmsPrisma } from "@/lib/prisma";
import { jsonError } from "@/lib/server/http";

export async function PATCH(request: Request) {
  const guard = await requirePermission(canCreateArticle);
  if (!guard.ok) return guard.response;
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || body.id.length > 100) return jsonError(400, "INVALID_ID", "Brak numeru pliku.");
  let data: ReturnType<typeof parseMediaMetadata>;
  try { data = parseMediaMetadata(body); }
  catch (error) { return jsonError(422, "INVALID_METADATA", error instanceof Error ? error.message : "Sprawdź dane pliku."); }
  try {
    const result = await cmsPrisma.media.updateMany({ where: { id: body.id, objectKey: { not: null } }, data });
    if (!result.count) return jsonError(404, "NOT_FOUND", "Nie znaleziono pliku biblioteki.");
    return Response.json({ data });
  } catch { return jsonError(503, "MEDIA_UNAVAILABLE", "Biblioteka mediów jest niedostępna."); }
}
