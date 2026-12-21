import Link from "next/link";
import { getPartidos, getTeamSummaries, getZonasLigaBenchmark } from "@/lib/data";
import { StandingsTable } from "@/components/StandingsTable";
import { DashboardGrid } from "@/components/DashboardGrid";
import { DashboardCourtBenchmark } from "@/components/DashboardCourtBenchmark";

export default function HomePage() {
  const teams = getTeamSummaries();
  const partidos = getPartidos();
  const zonas = getZonasLigaBenchmark();

  return (
    <div className="space-y-8">
      {/* Masthead editorial */}
      <section className="stagger-1 border-b-2 border-slate-900 pb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0EA5E9]">
              Rumbo Basket · Scouting Oficial LUB 26/27
            </p>
            <h1 className="font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-slate-900 sm:text-5xl">
              Tablero General LUB 2026/2027
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-[15px]">
              {partidos.length} partidos finalizados procesados desde FIBA LiveStats. Elegí cualquier
              club para abrir su ficha de scouting o explorá las 5 zonas de tiro de la liga.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-4 border-t border-slate-200 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <div>
              <div className="font-display text-2xl font-extrabold leading-none tabular-nums text-slate-900">
                {partidos.length}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Partidos</div>
            </div>
            <div className="h-7 w-px bg-slate-200" aria-hidden="true" />
            <div>
              <div className="font-display text-2xl font-extrabold leading-none tabular-nums text-slate-900">
                {teams.length}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Equipos</div>
            </div>
          </div>
        </div>
      </section>

      {/* Bloque asimétrico principal: ledger de eficiencia + cancha FIBA interactiva */}
      <div className="stagger-2 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DashboardGrid teams={teams} />
        </div>
        <div className="lg:col-span-7">
          <DashboardCourtBenchmark zonas={zonas} />
        </div>
      </div>

      {/* Tabla técnica completa */}
      <section id="posiciones" className="stagger-3 scroll-mt-20 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2.5">
          <div>
            <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-slate-900">
              Posiciones y Eficiencia LUB
            </h2>
            <p className="text-xs text-slate-500">
              Hacé clic en cualquier encabezado para ordenar. La barra en NetRtg compara cada equipo contra el líder.
            </p>
          </div>
          <Link
            href="/comparador"
            className="no-print btn-press rounded-lg bg-[#0F3578] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B285C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-2"
          >
            Comparar equipos
          </Link>
        </div>
        <StandingsTable teams={teams} />
        <p className="text-xs text-slate-500">
          Nota: la columna <strong>PTS</strong> incluye las sanciones administrativas de la FUBB en el Clasificatorio LUB 26/27 (
          <strong>Aguada: -2 pts</strong>, <strong>Larrañaga: -3 pts</strong>).
        </p>
      </section>
    </div>
  );
}
