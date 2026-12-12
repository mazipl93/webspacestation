import "server-only";
import { randomUUID } from "node:crypto";
import type { AtlasDraftSelection } from "./batch-publication";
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

export class AtlasBatchConflict extends Error {}
export class AtlasDraftValidationError extends Error {}

export function publishAtlasDrafts(selected: AtlasDraftSelection[], editorId: string) {
  return cmsPrisma.$transaction(async tx => {
    const versions = new Map(selected.map(({ id, version }) => [id, version]));
    const entries = await tx.atlasEntry.findMany({
      where: { id: { in: [...versions.keys()] }, status: "DRAFT" },
      orderBy: { id: "asc" },
      select: { id: true, name: true, slug: true, category: true, version: true },
    });
    if (entries.length !== versions.size || entries.some(entry => versions.get(entry.id) !== entry.version)) {
      throw new AtlasBatchConflict("Co najmniej jedna karta zmieniła się od zaznaczenia. Odśwież listę i spróbuj ponownie.");
    }

    const currentRevisions = await tx.atlasRevision.findMany({
      where: { OR: entries.map(entry => ({ entryId: entry.id, number: entry.version })) },
      select: { entryId: true, content: true },
    });
    const revisionsByEntry = new Map(currentRevisions.map(revision => [revision.entryId, revision.content]));
    const revisions: Prisma.AtlasRevisionCreateManyInput[] = [];
    const measurements: Prisma.AtlasMeasurementCreateManyInput[] = [];
    const published = entries.map(entry => {
      let draft: AtlasDraft;
      try {
        draft = parseAtlasDraft(revisionsByEntry.get(entry.id));
        assertReadyForAtlasReview(draft);
        if (draft.slug !== entry.slug || draft.category !== entry.category) {
          throw new Error("Adres lub kategoria karty nie zgadza się z zapisaną wersją.");
        }
      } catch (error) {
        const reason = error instanceof Error ? error.message : "Sprawdź dane karty.";
        throw new AtlasDraftValidationError(`${entry.name}. ${reason}`);
      }

      const reviewId = randomUUID();
      const publishedId = randomUUID();
      for (const [id, number, operation] of [
        [reviewId, entry.version + 1, "REVIEW"],
        [publishedId, entry.version + 2, "PUBLISH"],
      ] as const) {
        const { measurements: nested, ...revision } = revisionData(draft, number, editorId, operation);
        revisions.push({ ...revision, id, entryId: entry.id });
        measurements.push(...nested.create.map(measurement => ({ ...measurement, revisionId: id })));
      }
      return { ...entry, catalogueKey: draft.catalogueKey, publishedId };
    });

    await tx.atlasRevision.createMany({ data: revisions });
    if (measurements.length) await tx.atlasMeasurement.createMany({ data: measurements });

    for (const entry of published) {
      const updated = await tx.atlasEntry.updateMany({
        where: { id: entry.id, version: entry.version, status: "DRAFT" },
        data: {
          version: entry.version + 2,
          catalogueKey: entry.catalogueKey,
          publishedRevisionId: entry.publishedId,
          status: "PUBLISHED",
        },
      });
      if (updated.count !== 1) {
        throw new AtlasBatchConflict(`${entry.name} została zmieniona. Odśwież listę i spróbuj ponownie.`);
      }
    }

    return published.map(({ slug }) => slug);
  }, { timeout: 15_000 });
}
