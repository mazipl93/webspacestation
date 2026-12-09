export const EXCERPT_MAX = 300;

/** Strip HTML and collapse whitespace from RSS descriptions. */
export function stripHtml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** First 1–2 sentences, capped at EXCERPT_MAX — not full article body. */
export function buildExcerpt(raw: string): string {
  const text = stripHtml(raw);
  if (!text) return "";

  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [text];
  let excerpt = sentences.slice(0, 2).join(" ").trim();
  if (excerpt.length > EXCERPT_MAX) {
    excerpt = `${excerpt.slice(0, EXCERPT_MAX - 1).trimEnd()}…`;
  }
  return excerpt;
}
