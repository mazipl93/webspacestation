import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getCloudflareContext } from "@opennextjs/cloudflare";

function createPrisma(connectionString: string) {
  const adapter = new PrismaPg({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 1000,
  });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });
}

// A Workers request must not reuse database sockets from another invocation.
const requestClients = new WeakMap<object, PrismaClient>();
let localClient: PrismaClient | undefined;

function getPrisma(): PrismaClient {
  let context: ReturnType<typeof getCloudflareContext> | undefined;
  try {
    context = getCloudflareContext();
  } catch {
    // Next.js build and Node.js scripts do not run inside a Worker.
  }
  if (context?.ctx) {
    const existing = requestClients.get(context.ctx);
    if (existing) return existing;
    const env = context.env as { DATABASE_URL?: string; HYPERDRIVE?: { connectionString: string } };
    const url = env.HYPERDRIVE?.connectionString || env.DATABASE_URL || process.env.DATABASE_URL;
    if (!url) throw new Error("Missing database connection");
    const client = createPrisma(url);
    requestClients.set(context.ctx, client);
    return client;
  }
  if (!localClient) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("Missing database connection");
    localClient = createPrisma(url);
  }
  return localClient;
}

// Lazy facade keeps the existing imports and does not connect at module load.
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, key) {
    const client = getPrisma();
    const value = Reflect.get(client, key, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
