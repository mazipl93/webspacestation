// Only use for idempotent public reads. Never retry a write or an unknown failure.
const transient = new Set(["P1001", "P1002", "P1017", "ECONNRESET", "EPIPE", "08003", "08006", "57P01"]);
export async function readPublicOnceMore<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    const code = (error as {code?: unknown} | null)?.code;
    if (typeof code !== "string" || !transient.has(code)) throw error;
    console.warn("[public-read] transient connection failure", code);
    await new Promise(resolve => setTimeout(resolve, 100 + Math.floor(Math.random() * 100)));
    return read();
  }
}
