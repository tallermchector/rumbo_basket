import Link from "next/link";
import { notFound } from "next/navigation";
import { buildSimulationSnapshot } from "@/lib/analytics/simulator";
import { SimulatorClient } from "@/components/simulador/SimulatorClient";
import { formatFecha } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SimuladorPartidoPage({
  params,
}: {
  params: Promise<{ partidoId: string }>;
}) {
  const { partidoId: rawId } = await params;
  const partidoId = Number(rawId);
  if (!Number.isInteger(partidoId) || partidoId <= 0) {
    notFound();
  }

  const snapshot = buildSimulationSnapshot(partidoId);
  if (!snapshot) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/simulador"
          className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-semibold text-slate-600 transition-colors hover:text-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver al listado de partidos
        </Link>
        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
          <span>ID {snapshot.partidoId}</span>
          <span>·</span>
          <span>{formatFecha(snapshot.fecha)}</span>
          <span>·</span>
          <span
            className={`rounded px-2 py-0.5 font-sans text-[11px] font-semibold ${
              snapshot.mode === "backtest"
                ? "bg-amber-50 text-amber-800 border border-amber-200"
                : "bg-[#EBF1FB] text-[#0F3578] border border-[#0F3578]/20"
            }`}
          >
            {snapshot.mode === "backtest" ? "Modo backtest (sin fuga)" : "Partido futuro"}
          </span>
        </div>
      </div>

      <SimulatorClient snapshot={snapshot} />
    </div>
  );
}
