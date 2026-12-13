import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/guard";
import { canCreateArticle } from "@/lib/auth/permissions";
import { cmsPrisma } from "@/lib/prisma";
import { parseMediaMetadata } from "@/lib/media/r2";
import { getMediaStorage } from "@/lib/media/storage";
import { jsonError } from "@/lib/server/http";
import {
  COVER_MAX_INPUT_BYTES,
  isAcceptedCoverMime,
  processCoverImage,
} from "@/lib/media/process-cover-image";

export const runtime = "nodejs";

function safeFolderSegment(raw: string | null): string {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) return "drafts";
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(trimmed)) return "drafts";
  return trimmed;
}

export async function POST(request: NextRequest) {
  const guard = await requirePermission(canCreateArticle);
  if (!guard.ok) return guard.response;

  const storage = getMediaStorage();
  if (!storage) {
    return jsonError(503, "STORAGE_NOT_CONFIGURED", "Biblioteka mediów nie została jeszcze podłączona.");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError(400, "INVALID_BODY", "Oczekiwano multipart/form-data.");
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonError(400, "MISSING_FILE", "Brak pliku w polu „file”.");
  }

  if (file.size > COVER_MAX_INPUT_BYTES) {
    return jsonError(
      413,
      "FILE_TOO_LARGE",
      "Plik jest za duży (maks. 25 MB przed kompresją)."
    );
  }

  const mime = file.type || "application/octet-stream";
  if (!isAcceptedCoverMime(mime)) {
    return jsonError(
      400,
      "INVALID_TYPE",
      "Dozwolone formaty: JPG, PNG, WEBP, GIF."
    );
  }

  let metadata: ReturnType<typeof parseMediaMetadata>;
  try {
    metadata = parseMediaMetadata({
      caption: formData.get("caption"), credit: formData.get("credit"),
      license: formData.get("license"), sourceUrl: formData.get("sourceUrl"),
    });
  } catch (error) {
    return jsonError(400, "INVALID_METADATA", error instanceof Error ? error.message : "Popraw podpis i źródło.");
  }
  const folder = formData.get("articleId");
  const articleFolder = safeFolderSegment(typeof folder === "string" ? folder : null);
  const bytes = Buffer.from(await file.arrayBuffer());

  let processed;
  try {
    processed = await processCoverImage(bytes);
  } catch (err) {
    console.error("[cover-upload] sharp", err);
    return jsonError(400, "PROCESS_FAILED", "Nie udało się przetworzyć obrazu.");
  }

  const path = `wss/${articleFolder}/${randomUUID()}.webp`;
  const url = storage.publicUrl(path);
  try {
    await storage.upload(path, new Uint8Array(processed.buffer), processed.contentType);
  } catch (error) {
    console.error("[cover-upload] unable to store image", error instanceof Error ? error.name : "");
    return jsonError(502, "UPLOAD_FAILED", "Magazyn mediów nie przyjął pliku.");
  }

  try {
    const media = await cmsPrisma.media.create({ data: {
      url, objectKey: path, type: processed.contentType, width: processed.width,
      height: processed.height, ...metadata,
    }, select: { id: true } });
    return NextResponse.json({ data: { id: media.id, url, path, width: processed.width, height: processed.height } });
  } catch {
    // Delete the object only after confirming that the insert did not commit.
    try {
      if (!await cmsPrisma.media.findUnique({ where: { objectKey: path }, select: { id: true } })) {
        await storage.remove(path);
      }
    } catch { console.error("[cover-upload] could not reconcile media entry", path); }
    return jsonError(503, "MEDIA_NOT_SAVED", "Nie udało się potwierdzić zapisu w bibliotece mediów.");
  }
}
