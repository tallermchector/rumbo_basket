import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;
let clientInstance: ReturnType<typeof postgres> | null = null;

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  if (!url || !url.startsWith("postgres")) return false;
  if (url.includes("[YOUR-PASSWORD]") || url.includes("YOUR_PASSWORD")) return false;
  return !/\[.*\]/.test(url);
}

export function getDb() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL no está configurada o contiene un placeholder sin reemplazar.");
  }
  if (!dbInstance) {
    const url = process.env.DATABASE_URL!;
    const isLocal = url.includes("localhost") || url.includes("127.0.0.1");
    clientInstance = postgres(url, {
      prepare: false,
      max: 5,
      idle_timeout: 20,
      connect_timeout: 15,
      ssl: isLocal ? false : "require",
    });
    dbInstance = drizzle(clientInstance, { schema });
  }
  return dbInstance;
}

export async function closeDb() {
  if (clientInstance) {
    await clientInstance.end();
    clientInstance = null;
    dbInstance = null;
  }
}
