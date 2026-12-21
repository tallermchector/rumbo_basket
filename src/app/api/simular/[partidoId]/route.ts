import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getPrecomputedSimulation,
  simulatePartido,
} from "@/lib/analytics/simulator";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  sims: z.coerce.number().int().min(100).max(5000).optional(),
  seed: z.coerce.number().int().optional(),
  pace: z.coerce.number().min(50).max(100).optional(),
  homeAdv: z.coerce.number().min(-15).max(15).optional(),
  form: z.enum(["sea", "l5"]).optional(),
  locAdj: z.coerce.number().min(-25).max(25).optional(),
  visAdj: z.coerce.number().min(-25).max(25).optional(),
  source: z.enum(["live", "precomputed"]).default("live"),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ partidoId: string }> }
) {
  const { partidoId: rawId } = await context.params;
  const partidoId = Number(rawId);

  if (!Number.isInteger(partidoId) || partidoId <= 0) {
    return NextResponse.json(
      { error: "ID de partido inválido. Debe ser un entero positivo." },
      { status: 400 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const rawParams: Record<string, string> = {};
  for (const key of ["sims", "seed", "pace", "homeAdv", "form", "locAdj", "visAdj", "source"]) {
    const val = sp.get(key);
    if (val !== null && val !== "") {
      rawParams[key] = val;
    }
  }

  const parsed = querySchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Parámetros de simulación inválidos.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { source, ...simOptions } = parsed.data;
  if (source === "precomputed") {
    const precomputed = getPrecomputedSimulation(partidoId);
    if (precomputed) {
      return NextResponse.json({
        source: "precomputed",
        ...precomputed,
      });
    }
  }

  const result = simulatePartido(partidoId, simOptions);
  if (!result) {
    return NextResponse.json(
      { error: `No se encontró el partido ${partidoId} en el fixture LUB.` },
      { status: 404 }
    );
  }

  return NextResponse.json({
    source: "live",
    hasPrecomputed: getPrecomputedSimulation(partidoId) !== null,
    ...result,
  });
}
