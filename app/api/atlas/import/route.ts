import { createHash, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { createAtlasDrafts } from "@/lib/atlas/server";
import { parseAtlasDraft } from "@/lib/atlas/editorial";
import { jsonError } from "@/lib/server/http";

export const runtime = "nodejs";

const hash = (value: string) => createHash("sha256").update(value).digest();

export async function POST(request: Request) {
  const token = process.env.ATLAS_WORK_TOKEN?.trim();
  const header = request.headers.get("authorization") ?? "";
  if (!token || token.length < 32 || !timingSafeEqual(hash(header), hash(`Bearer ${token}`))) {
    return jsonError(401, "UNAUTHORIZED", "Brak uprawnień do importu.");
  }
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.objects) || !body.objects.length || body.objects.length > 20) {
    return jsonError(400, "INVALID_BATCH", "Partia powinna zawierać od 1 do 20 obiektów.");
  }
  try {
    const drafts = body.objects.map(parseAtlasDraft);
    if (drafts.some((draft: ReturnType<typeof parseAtlasDraft>) => !draft.catalogueKey)) {
      return jsonError(400, "CATALOGUE_KEY_REQUIRED", "Każdy importowany obiekt wymaga stałego identyfikatora katalogowego.");
    }
    return Response.json({ data: await createAtlasDrafts(drafts, "atlas-work") }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return jsonError(error.code === "P2002" ? 409 : 503, "ATLAS_STORAGE",
        error.code === "P2002" ? "Partia zawiera istniejący adres lub identyfikator. Partia nie została zapisana." : "Baza Atlasu jest niedostępna.");
    }
    return jsonError(422, "ATLAS_INVALID", error instanceof Error ? error.message : "Nie udało się sprawdzić partii.");
  }
}
