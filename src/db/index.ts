import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;
let clientInstance: ReturnType<typeof postgres> | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith("postgres"));
}

export function getDb() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL no está configurada.");
  }
  if (!dbInstance) {
    clientInstance = postgres(process.env.DATABASE_URL!, { prepare: false });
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
