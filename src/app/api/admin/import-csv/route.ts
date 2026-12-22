import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isDatabaseConfigured } from "@/db";
import { importCsvDirectoryToPostgres } from "@/db/import-csv";
import { clearAdvancedCache } from "@/lib/data/advanced";
import { getAuthenticatedAdmin } from "@/lib/supabase/server";

export async function POST() {
  const auth = await getAuthenticatedAdmin();
  if (!auth.configured) {
    return NextResponse.json({ error: "Supabase Auth no está configurado." }, { status: 503 });
  }
  if (!auth.user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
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
