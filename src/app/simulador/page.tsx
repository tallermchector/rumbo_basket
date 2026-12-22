import Link from "next/link";
import { getScheduleGames } from "@/lib/analytics/simulator";
import { TeamLogo } from "@/components/TeamLogo";
import { formatFecha } from "@/lib/utils";
import { ArrowRight, FlaskConical, CalendarClock, History } from "lucide-react";

export const dynamic = "force-dynamic";

export default function SimuladorIndexPage() {
  const games = getScheduleGames();
  const upcoming = games.filter((g) => g.estado.toLowerCase() !== "finalizado");
  const finished = [...games.filter((g) => g.hasBoxscore)].reverse();

  const featuredFuture = upcoming.find((g) => g.id === 2919707) ?? upcoming[0] ?? null;
  const featuredBacktest = finished.find((g) => g.id === 2919731) ?? finished[0] ?? null;

  return (
    <div className="space-y-8">
      <section className="border-b-2 border-slate-900 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3578]">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Motor Monte Carlo · 1.000 corridas deterministas
            </div>
            <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight text-slate-900 sm:text-5xl">
              Simulador y Backtest LUB
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Proyectá partidos programados o auditá encuentros ya disputados en modo{" "}
              <strong>backtest estricto</strong> (excluye el partido objetivo y cualquier fecha igual o posterior).
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-4 text-right">
            <div>
              <div className="font-display text-2xl font-extrabold leading-none tabular-nums text-[#0F3578]">
                {upcoming.length}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Programados</div>
            </div>
            <div className="h-7 w-px bg-slate-200" aria-hidden="true" />
            <div>
              <div className="font-display text-2xl font-extrabold leading-none tabular-nums text-slate-900">
                {finished.length}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Auditable</div>
            </div>
          </div>
        </div>
      </section>

      {/* Destacados */}
      <section className="grid gap-4 md:grid-cols-2">
        {featuredFuture && (
          <Link
            href={`/simulador/${featuredFuture.id}`}
            className="hover-card group flex flex-col justify-between rounded-xl border-2 border-[#0F3578]/25 bg-white p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-[#EBF1FB] px-2 py-0.5 text-[11px] font-semibold text-[#0F3578]">
                  <CalendarClock className="h-3 w-3" aria-hidden="true" />
                  Próximo destacado
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {formatFecha(featuredFuture.fecha)} · #{featuredFuture.id}
                </span>
              </div>
              <h2 className="mt-3 flex flex-wrap items-center gap-2 font-display text-2xl font-extrabold leading-tight tracking-tight text-slate-900 group-hover:text-[#0F3578] sm:text-3xl">
                <TeamLogo team={featuredFuture.local} size="lg" priority />
                <span>{featuredFuture.local}</span>
                <span className="text-lg font-bold text-slate-400">vs.</span>
                <TeamLogo team={featuredFuture.visitante} size="lg" priority />
                <span>{featuredFuture.visitante}</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {featuredFuture.sede} · {featuredFuture.resultadoOHora}
              </p>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3578]">
              Simular 1.000 corridas
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </Link>
        )}

        {featuredBacktest && (
          <Link
            href={`/simulador/${featuredBacktest.id}`}
            className="hover-card group flex flex-col justify-between rounded-xl border-2 border-slate-200 bg-white p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  <History className="h-3 w-3" aria-hidden="true" />
                  Backtest destacado
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {formatFecha(featuredBacktest.fecha)} · #{featuredBacktest.id}
                </span>
              </div>
              <h2 className="mt-3 flex flex-wrap items-center gap-2 font-display text-2xl font-extrabold leading-tight tracking-tight text-slate-900 group-hover:text-[#0F3578] sm:text-3xl">
                <TeamLogo team={featuredBacktest.local} size="lg" priority />
                <span>{featuredBacktest.local}</span>
                <span className="text-lg font-bold text-slate-400">vs.</span>
                <TeamLogo team={featuredBacktest.visitante} size="lg" priority />
                <span>{featuredBacktest.visitante}</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Real: <span className="font-mono font-semibold text-slate-800">{featuredBacktest.resultadoOHora}</span> · Sin fuga de datos
              </p>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 group-hover:text-[#0F3578]">
              Auditar predicción vs. real
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </Link>
        )}
      </section>

      {/* Partidos programados */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Partidos programados ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <p className="rounded-xl border border-[#DCE2EA] bg-white p-4 text-sm text-slate-500">
            No hay partidos pendientes en el fixture.
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Partidos programados para simular"
            className="overflow-x-auto rounded-xl border border-[#DCE2EA] bg-white"
          >
            <table className="w-full min-w-[540px] border-collapse text-sm">
              <thead>
                <tr className="border-b-2 border-slate-900 bg-slate-50 text-left font-mono text-xs text-slate-600">
                  <th className="px-3 py-2.5">Fecha</th>
                  <th className="px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Cruce</th>
                  <th className="px-3 py-2.5">Sede</th>
                  <th className="px-3 py-2.5">Hora</th>
                  <th className="px-3 py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {upcoming.map((g) => (
                  <tr key={g.id} className="hover:bg-[#EBF1FB]/50">
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-slate-600">
                      {formatFecha(g.fecha)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-slate-500">
                      {g.id}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-slate-900">
                      {g.local} <span className="font-normal text-slate-400">vs.</span> {g.visitante}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-600">{g.sede}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-slate-700">
                      {g.resultadoOHora}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      <Link
                        href={`/simulador/${g.id}`}
                        className="btn-press inline-flex min-h-[36px] items-center rounded-lg bg-[#0F3578] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B285C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
                      >
                        Simular
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Partidos finalizados (Backtest) */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Partidos finalizados — Auditoría backtest ({finished.length})
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-label="Partidos finalizados para auditoría backtest"
          className="max-h-[480px] overflow-auto rounded-xl border border-[#DCE2EA] bg-white"
        >
          <table className="w-full min-w-[480px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50">
              <tr className="border-b-2 border-slate-900 text-left font-mono text-xs text-slate-600">
                <th className="px-3 py-2.5">Fecha</th>
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Cruce</th>
                <th className="px-3 py-2.5 text-center">Resultado</th>
                <th className="px-3 py-2.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {finished.map((g) => (
                <tr key={g.id} className="hover:bg-[#EBF1FB]/40">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs tabular-nums text-slate-600">
                    {formatFecha(g.fecha)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs tabular-nums text-slate-500">
                    {g.id}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">
                    {g.local} <span className="text-slate-400">vs.</span> {g.visitante}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-center font-mono text-xs font-semibold tabular-nums text-slate-800">
                    {g.resultadoOHora}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <Link
                      href={`/simulador/${g.id}`}
                      className="btn-press inline-flex min-h-[36px] items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#0F3578]/40 hover:text-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
                    >
                      Backtest
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
