import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { clearCsvCache } from "@/lib/csv/loader";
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
  clearCsvCache();
  clearAdvancedCache();
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, message: "Caché invalidada correctamente." });
}
