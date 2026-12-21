import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { clearCsvCache } from "@/lib/csv/loader";
import { clearAdvancedCache } from "@/lib/data/advanced";

export async function POST() {
  clearCsvCache();
  clearAdvancedCache();
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, message: "Caché invalidada correctamente." });
}
