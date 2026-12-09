export function getOpenAIKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key || null;
}
