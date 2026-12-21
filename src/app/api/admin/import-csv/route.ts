import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isDatabaseConfigured } from "@/db";
import { importCsvDirectoryToPostgres } from "@/db/import-csv";
import { clearAdvancedCache } from "@/lib/data/advanced";

export async function POST() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL no está configurada." },
      { status: 400 }
    );
  }
  try {
    const summary = await importCsvDirectoryToPostgres();
    clearAdvancedCache();
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al importar CSVs a PostgreSQL" },
      { status: 500 }
    );
  }
}
