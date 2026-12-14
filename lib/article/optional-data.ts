/** Keep optional article enrichments off the critical publication read path. */
export function articleMayHaveLaunch(category: string): boolean {
  return category === "misje" || category === "iss" || category === "technologie";
}

export async function optionalArticleData<T>(
  label: string,
  read: () => Promise<T>,
  fallback: T,
): Promise<T> {
  try {
    return await read();
  } catch (error) {
    // Do not turn a published article into an error because of a secondary widget.
    console.warn("[article optional]", label, error instanceof Error ? error.name : "unknown");
    return fallback;
  }
}
