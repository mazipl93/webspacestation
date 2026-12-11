import { Prisma } from "@prisma/client";
import { revalidatePath, revalidateTag } from "next/cache";
import {ATLAS_HOME_TAG,ATLAS_LIST_TAG,atlasEntryTag} from "@/lib/cache/tags";
import { requirePermission } from "@/lib/auth/guard";
import { canCreateArticle, canPublishArticle } from "@/lib/auth/permissions";
import { createAtlasDrafts, reviseAtlasEntry } from "@/lib/atlas/server";
import { parseAtlasDraft } from "@/lib/atlas/editorial";
import { forbidden, jsonError } from "@/lib/server/http";

export async function POST(request: Request) {
  const guard = await requirePermission(canCreateArticle);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const operation = body?.operation;
  if (!["DRAFT", "REVIEW", "PUBLISH", "RESTORE"].includes(operation)) {
    return jsonError(400, "INVALID_OPERATION", "Wybierz akcję.");
  }

  const mayPublish = canPublishArticle(guard.user.role);
  if (operation === "PUBLISH" && !mayPublish) return forbidden();

  try {
    if (!body.id) {
      if (operation !== "DRAFT" && operation !== "REVIEW") return jsonError(400, "INVALID_OPERATION", "Najpierw utwórz szkic.");
      const [created] = await createAtlasDrafts([parseAtlasDraft(body.draft)], guard.user.id, operation);
      return Response.json({ data: created }, { status: 201 });
    }
    if (typeof body.id !== "string" || !Number.isSafeInteger(body.version) || body.version < 1 ||
        (operation === "RESTORE" && (!Number.isSafeInteger(body.restoreNumber) || body.restoreNumber < 1))) {
      return jsonError(400, "INVALID_VERSION", "Niepoprawna wersja karty.");
    }
    const saved = await reviseAtlasEntry({
      id: body.id, version: body.version, operation, input: body.draft, editorId: guard.user.id,
      restoreNumber: body.restoreNumber, mayPublish, canEditOthers: mayPublish,
    });
    if (operation === "PUBLISH") {
      revalidateTag(ATLAS_HOME_TAG);
      revalidateTag(ATLAS_LIST_TAG);
      revalidateTag(atlasEntryTag(saved.slug));
      revalidatePath("/atlas/[category]/[slug]", "page");
      revalidatePath("/atlas-kosmosu/[group]", "page");
      revalidatePath("/");
      revalidatePath("/atlas");
      revalidatePath("/sitemaps/atlas.xml");
    }
    return Response.json({ data: saved });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return jsonError(error.code === "P2002" ? 409 : 503, "ATLAS_STORAGE",
        error.code === "P2002" ? "Identyfikator lub adres już istnieje." : "Baza Atlasu jest niedostępna.");
    }
    if (error instanceof Prisma.PrismaClientUnknownRequestError ||
        error instanceof Prisma.PrismaClientInitializationError) {
      console.error("[atlas write]", error);
      return jsonError(503, "ATLAS_STORAGE", "Baza Atlasu jest niedostępna.");
    }
    return jsonError(422, "ATLAS_INVALID", error instanceof Error ? error.message : "Nie udało się zapisać.");
  }
}
