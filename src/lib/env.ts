import { z } from "zod";
import fs from "node:fs";
import path from "node:path";

const envSchema = z.object({
  DATA_SOURCE: z.enum(["csv", "postgres"]).default("csv"),
  CSV_DATA_DIR: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().optional(),
  FIBA_COMPETITION_ID: z.string().default("48785"),
});

export type AppEnv = z.infer<typeof envSchema>;

export function getEnv(): AppEnv {
  const parsed = envSchema.safeParse({
    DATA_SOURCE: process.env.DATA_SOURCE || "csv",
    CSV_DATA_DIR: process.env.CSV_DATA_DIR,
    DATABASE_URL: process.env.DATABASE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    FIBA_COMPETITION_ID: process.env.FIBA_COMPETITION_ID || "48785",
  });
  if (!parsed.success) {
    return {
      DATA_SOURCE: "csv",
      FIBA_COMPETITION_ID: "48785",
    };
  }
  return parsed.data;
}

export function getSupabasePublicKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = getSupabasePublicKey();
  return Boolean(url && key && url.startsWith("http") && key.length > 10);
}

/**
 * Autodetecta el directorio CSV priorizando:
 *   1. CSV_DATA_DIR
 *   2. ./scripts/salida_fubb (salida fresca del pipeline)
 *   3. ./docs/referencia/datos/salida_fubb (13 CSVs completos)
 *   4. ./data/salida_fubb
 *   5. ./data
 */
export function resolveCsvDataDir(userDir?: string): string {
  const cwd = process.cwd();
  const candidates = [
    userDir || process.env.CSV_DATA_DIR,
    path.join(cwd, "scripts", "salida_fubb"),
    path.join(cwd, "docs", "referencia", "datos", "salida_fubb"),
    path.join(cwd, "data", "salida_fubb"),
    path.join(cwd, "data"),
  ].filter((v): v is string => Boolean(v));

  for (const dir of candidates) {
    const abs = path.isAbsolute(dir) ? dir : path.resolve(cwd, dir);
    if (fs.existsSync(path.join(abs, "equipos_por_partido.csv"))) {
      return abs;
    }
  }
  return path.join(cwd, "scripts", "salida_fubb");
}
