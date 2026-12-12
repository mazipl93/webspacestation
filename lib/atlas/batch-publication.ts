export const ATLAS_DRAFT_PAGE_SIZE = 20;

export type AtlasDraftSelection = { id: string; version: number };

export function parseAtlasDraftSelection(input: unknown): AtlasDraftSelection[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > ATLAS_DRAFT_PAGE_SIZE) return null;
  const selected: AtlasDraftSelection[] = [];
  const ids = new Set<string>();

  for (const item of input) {
    if (!item || typeof item !== "object") return null;
    const { id, version } = item;
    if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(id) || ids.has(id) ||
        typeof version !== "number" || !Number.isSafeInteger(version) || version < 1) return null;
    ids.add(id);
    selected.push({ id, version });
  }

  return selected;
}
