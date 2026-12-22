import { getPartidos, getTeamSummaries, getZonasPorEquipo } from "@/lib/data";
import { getMatchupZoneEdges } from "@/lib/data/advanced";
import { getScheduleGames } from "@/lib/analytics/simulator";
import { MatchupComparator } from "@/components/MatchupComparator";
import { FourFactorsDuel } from "@/components/scouting/FourFactorsDuel";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ComparatorPage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  const teams = getTeamSummaries();
  const zones = getZonasPorEquipo();
  const partidos = getPartidos();

  const teamA = teams.find((t) => t.slug === a) ?? teams[0];
  const teamB =
    teams.find((t) => t.slug === b && t.slug !== teamA?.slug) ??
    teams.find((t) => t.slug !== teamA?.slug) ??
    teams[0];

  const edges = teamA && teamB ? getMatchupZoneEdges(teamA.equipo, teamB.equipo) : null;
  const expectedPace = teamA && teamB ? 0.5 * (teamA.pace + teamB.pace) : 0;

  // Buscar cruce directo en el fixture (priorizando partido programado sobre finalizado)
  const schedule = getScheduleGames();
  const matchingGames =
    teamA && teamB
      ? schedule.filter(
          (g) =>
            (g.local === teamA.equipo && g.visitante === teamB.equipo) ||
            (g.local === teamB.equipo && g.visitante === teamA.equipo)
        )
      : [];
  const targetSimGame =
    matchingGames.find((g) => g.estado.toLowerCase() !== "finalizado") ??
    matchingGames[matchingGames.length - 1] ??
    null;
  const simHref = targetSimGame ? `/simulador/${targetSimGame.id}` : "/simulador";

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Comparador / Matchup Pre-Partido
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            URL compartible: <code className="font-mono text-xs">/comparador?a={teamA?.slug}&amp;b={teamB?.slug}</code> ·
            Ritmo esperado: <span className="font-mono font-semibold">{expectedPace.toFixed(1)} pos/PJ</span>
          </p>
        </div>
        {teamA && teamB && (
          <div className="no-print flex flex-wrap gap-2">
            <Link
              href={simHref}
              className="btn-press rounded-lg bg-[#0F3578] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B285C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-1"
            >
              {targetSimGame ? `Simular este cruce (#${targetSimGame.id})` : "Simular este cruce"}
            </Link>
            <Link
              href={`/equipos/${teamA.slug}`}
              className="btn-press rounded-lg border border-[#0F3578]/25 bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#0F3578] hover:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
            >
              Ficha {teamA.codigo}
            </Link>
            <Link
              href={`/equipos/${teamB.slug}`}
              className="btn-press rounded-lg border border-[#B91C1C]/25 bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
            >
              Ficha {teamB.codigo}
            </Link>
          </div>
        )}
      </section>

      {teamA && teamB && (
        <FourFactorsDuel
          teamA={teamA.equipo}
          teamB={teamB.equipo}
          rows={[
            { label: "ORtg", aVal: teamA.ortg, bVal: teamB.ortg, aText: teamA.ortg.toFixed(1), bText: teamB.ortg.toFixed(1), higherIsBetter: true },
            { label: "DRtg (inv.)", aVal: teamA.drtg, bVal: teamB.drtg, aText: teamA.drtg.toFixed(1), bText: teamB.drtg.toFixed(1), higherIsBetter: false },
            { label: "eFG%", aVal: teamA.efg, bVal: teamB.efg, aText: `${teamA.efg.toFixed(1)}%`, bText: `${teamB.efg.toFixed(1)}%`, higherIsBetter: true },
            { label: "TOV% (inv.)", aVal: teamA.tov, bVal: teamB.tov, aText: `${teamA.tov.toFixed(1)}%`, bText: `${teamB.tov.toFixed(1)}%`, higherIsBetter: false },
            { label: "ORB%", aVal: teamA.orb, bVal: teamB.orb, aText: `${teamA.orb.toFixed(1)}%`, bText: `${teamB.orb.toFixed(1)}%`, higherIsBetter: true },
            { label: "FTr", aVal: teamA.ftr, bVal: teamB.ftr, aText: teamA.ftr.toFixed(1), bText: teamB.ftr.toFixed(1), higherIsBetter: true },
          ]}
        />
      )}

      {teamA && teamB && edges && (
        <section className="grid gap-4 md:grid-cols-2">
          {[
            { title: `Dónde lastima ${teamA.equipo} a ${teamB.equipo}`, rows: edges.aToB, accent: "text-[#0F3578]" },
            { title: `Dónde lastima ${teamB.equipo} a ${teamA.equipo}`, rows: edges.bToA, accent: "text-[#B91C1C]" },
          ].map((panel) => (
            <div key={panel.title} className="print-keep min-w-0 rounded-xl border border-[#DCE2EA] bg-white p-3.5 sm:p-4">
              <h2 className={`mb-2 text-xs font-bold uppercase tracking-wide ${panel.accent}`}>
                {panel.title}
              </h2>
              <div
                tabIndex={0}
                role="region"
                aria-label={panel.title}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[320px] border-collapse text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-1.5 pr-2 text-left">Zona</th>
                      <th className="whitespace-nowrap py-1.5 px-1.5 text-right">Atq</th>
                      <th className="whitespace-nowrap py-1.5 px-1.5 text-right">Def</th>
                      <th className="whitespace-nowrap py-1.5 px-1.5 text-right">Ventaja</th>
                      <th className="whitespace-nowrap py-1.5 pl-1.5 text-right">Lectura</th>
                    </tr>
                  </thead>
                  <tbody>
                    {panel.rows.map((r) => (
                      <tr key={r.zone} className="border-b border-slate-100 last:border-0">
                        <td className="py-1.5 pr-2 font-medium text-slate-800">{r.zone}</td>
                        <td className="whitespace-nowrap py-1.5 px-1.5 text-right font-mono tabular-nums">{r.offFgPct.toFixed(1)}%</td>
                        <td className="whitespace-nowrap py-1.5 px-1.5 text-right font-mono tabular-nums">{r.defOppFgPct.toFixed(1)}%</td>
                        <td
                          className={`whitespace-nowrap py-1.5 px-1.5 text-right font-mono font-bold tabular-nums ${
                            r.advantagePp >= 3
                              ? "text-[#0F766E]"
                              : r.advantagePp <= -3
                                ? "text-[#B91C1C]"
                                : "text-slate-600"
                          }`}
                        >
                          {r.advantagePp > 0 ? "+" : ""}
                          {r.advantagePp.toFixed(1)} pp
                        </td>
                        <td className="whitespace-nowrap py-1.5 pl-1.5 text-right">
                          {r.lowSample ? (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                              &lt;20 FGA
                            </span>
                          ) : r.flag === "foco" ? (
                            <span className="rounded bg-[#CCFBF1] px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                              Foco
                            </span>
                          ) : r.flag === "trampa" ? (
                            <span className="rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                              Trampa
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">Neutro</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>
      )}

      <MatchupComparator teams={teams} zones={zones} partidos={partidos} />
    </div>
  );
}
