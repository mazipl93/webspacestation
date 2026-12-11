import "server-only";
import { Prisma } from "@prisma/client";
import { cmsPrisma } from "@/lib/prisma";
import { assertReadyForAtlasReview, parseAtlasDraft, type AtlasDraft, type AtlasOperation } from "./editorial";

export const atlasSearchText = (value: string) => value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, " ").replace(/\b(m|ngc|ic|hd|hip)\s+(?=[0-9])/g, "$1").trim();

const revisionData = (draft: AtlasDraft, number: number, editorId: string, operation: AtlasOperation) => ({
  number, editorId, operation, name: draft.name,
  searchText: atlasSearchText([draft.name, draft.catalogueKey, ...draft.aliases, draft.category].join(" ")),
  content: draft as Prisma.InputJsonValue,
  measurements: { create: draft.measurements },
});

export function createAtlasDrafts(drafts: AtlasDraft[], editorId: string, operation: "DRAFT" | "REVIEW" = "DRAFT") {
  if (operation === "REVIEW") drafts.forEach(assertReadyForAtlasReview);
  return cmsPrisma.$transaction(drafts.map(draft => cmsPrisma.atlasEntry.create({
    data: {
      slug: draft.slug, catalogueKey: draft.catalogueKey, name: draft.name,
      category: draft.category, status: operation,
      revisions: { create: revisionData(draft, 1, editorId, operation) },
    },
    select: { id: true, slug: true, version: true },
  })));
}

export async function reviseAtlasEntry(args: {
  id: string;
  version: number;
  editorId: string;
  mayPublish: boolean;
  canEditOthers: boolean;
  operation: AtlasOperation;
  input?: unknown;
  restoreNumber?: number;
}) {
  return cmsPrisma.$transaction(async tx => {
    const entry = await tx.atlasEntry.findUnique({ where: { id: args.id } });
    if (!entry || entry.version !== args.version) throw new Error("Karta została zmieniona. Odśwież formularz.");
    if (!args.canEditOthers) {
      const firstRevision = await tx.atlasRevision.findUnique({
        where: { entryId_number: { entryId: entry.id, number: 1 } }, select: { editorId: true },
      });
      if (firstRevision?.editorId !== args.editorId || entry.publishedRevisionId) throw new Error("Nie masz uprawnień do edycji tej karty.");
    }

    const publishing = args.operation === "PUBLISH";
    if (publishing && (!args.mayPublish || entry.status !== "REVIEW")) throw new Error("Publikacja wymaga uprawnień redaktora i karty w kolejce do sprawdzenia.");

    const fromHistory = publishing || args.operation === "RESTORE";
    const sourceRevision = fromHistory ? await tx.atlasRevision.findUnique({
      where: { entryId_number: { entryId: entry.id, number: publishing ? entry.version : args.restoreNumber ?? 0 } },
    }) : null;
    if (fromHistory && !sourceRevision) throw new Error("Nie znaleziono wersji karty.");
    const draft = parseAtlasDraft(fromHistory ? sourceRevision?.content : args.input);
    if (publishing && JSON.stringify(parseAtlasDraft(args.input)) !== JSON.stringify(draft)) {
      throw new Error("Zapisz wprowadzone zmiany i przekaż kartę ponownie do sprawdzenia.");
    }
    if (draft.slug !== entry.slug || draft.category !== entry.category) throw new Error("Adres i kategoria istniejącej karty są stałe.");
    if (publishing || args.operation === "REVIEW") assertReadyForAtlasReview(draft);

    const nextVersion = entry.version + 1;
    const updated = await tx.atlasEntry.updateMany({
      where: { id: entry.id, version: entry.version },
      data: {
        version: nextVersion, name: draft.name, catalogueKey: draft.catalogueKey,
        status: publishing ? "REVIEW" : args.operation === "REVIEW" ? "REVIEW" : "DRAFT",
      },
    });
    if (updated.count !== 1) throw new Error("Karta została zmieniona. Odśwież formularz.");

    const revision = await tx.atlasRevision.create({
      data: { entryId: entry.id, ...revisionData(draft, nextVersion, args.editorId, args.operation) },
    });
    if (publishing) await tx.atlasEntry.update({ where: { id: entry.id }, data: { publishedRevisionId: revision.id, status: "PUBLISHED" } });
    return { id: entry.id, slug: entry.slug, version: nextVersion };
  });
}
