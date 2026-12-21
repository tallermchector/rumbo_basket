import Link from "next/link";
import { getPartidos, getTeamSummaries, getZonasLigaBenchmark } from "@/lib/data";
import { StandingsTable } from "@/components/StandingsTable";
import { DashboardGrid } from "@/components/DashboardGrid";

export default function HomePage() {
  const teams = getTeamSummaries();
  const partidos = getPartidos();
  const zonas = getZonasLigaBenchmark();
  const maxFreq = Math.max(...zonas.map((z) => z["Frec_Liga%"]), 1);

  return (
    <div className="space-y-8">
      <section className="border-b border-slate-200 pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Tablero General LUB 2026/2027
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-600 sm:text-base">
              {partidos.length} partidos finalizados procesados desde FIBA LiveStats. Hacé clic en cualquier
              encabezado para ordenar o en un club para abrir su ficha colectiva de scouting.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#0F3578]/20 bg-[#0F3578]/5 px-3 py-1.5 text-xs font-semibold text-[#0F3578]">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full rounded-full bg-[#0F3578]/35 opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0F3578]" />
            </span>
            Liga en curso · {teams.length} equipos
          </div>
        </div>
      </section>

      <DashboardGrid teams={teams} />

      <section id="posiciones" className="scroll-mt-20 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">Posiciones y Eficiencia LUB</h2>
          <Link
            href="/comparador"
            className="no-print btn-press rounded-lg bg-[#0F3578] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B285C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-2"
          >
            Comparador / Matchup Pre-Partido
          </Link>
        </div>
        <StandingsTable teams={teams} />
        <p className="text-xs text-slate-500">
          Nota: la columna <strong>PTS</strong> incluye las sanciones administrativas de la FUBB en el Clasificatorio LUB 26/27 (
          <strong>Aguada: -2 pts</strong>, <strong>Larrañaga: -3 pts</strong>).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Benchmark espacial de la LUB (5 zonas FIBA)</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {zonas.map((z) => {
            const freqRatio = Math.max(0.06, Math.min(1, z["Frec_Liga%"] / maxFreq));
            return (
              <div
                key={z.Zona}
                className="hover-card rounded-lg border border-slate-200 bg-white p-3.5"
              >
                <div className="text-xs font-medium text-slate-600">{z.Zona}</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0F3578]">
                  {z["FG_Liga%"].toFixed(1)}%
                </div>
                <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500">
                  {z.PPS_Liga.toFixed(2)} PPS · {z["Frec_Liga%"].toFixed(1)}% vol.
                </div>
                <div
                  className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                  aria-hidden="true"
                >
                  <div
                    className="bar-scale h-full w-full origin-left rounded-full bg-[#0F3578]/75"
                    style={{ transform: `scaleX(${freqRatio})` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
