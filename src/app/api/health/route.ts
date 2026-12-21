import { NextResponse } from "next/server";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { getPartidos } from "@/lib/data";
import { getActiveCsvDir, hasPbpCsv } from "@/lib/csv/loader";
import { isDatabaseConfigured } from "@/db";

export async function GET() {
  const env = getEnv();
  const partidos = getPartidos();
  return NextResponse.json({
    ok: true,
    dataSource: env.DATA_SOURCE,
    csvDir: getActiveCsvDir(),
    hasPbpCsv: hasPbpCsv(),
    gamesCount: partidos.length,
    databaseConfigured: isDatabaseConfigured(),
    supabaseAuthConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
