import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { isDatabaseConfigured } from "@/db";
import { syncGameToPostgres } from "@/lib/fiba/sync";
import { clearAdvancedCache } from "@/lib/data/advanced";

const bodySchema = z.object({
  gameId: z.string().regex(/^\d{5,9}$/, "ID de partido inválido"),
  fecha: z.string().optional(),
  sede: z.string().optional(),
});

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL no está configurada para sincronizar hacia PostgreSQL." },
      { status: 400 }
    );
  }
  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Payload inválido" }, { status: 400 });
  }
  try {
    const game = await syncGameToPostgres(parsed.data.gameId, {
      fecha: parsed.data.fecha,
      sede: parsed.data.sede,
    });
    clearAdvancedCache();
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, game });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al sincronizar partido" },
      { status: 500 }
    );
  }
}
