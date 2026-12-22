import Link from "next/link";
import { notFound } from "next/navigation";
import { getTeamDetail, getTeamSummaries } from "@/lib/data";
import {
  getDefenseZonesByTeam,
  getTeamPercentileMap,
  getTeamShotQuality,
  getTeamSplits,
} from "@/lib/data/advanced";
import { LineupsTable } from "@/components/LineupsTable";
import { TeamLogo } from "@/components/TeamLogo";
import { FibaZoneCourtSvg } from "@/components/scouting/FibaZoneCourtSvg";
import { KpiDeltaCard } from "@/components/scouting/KpiDeltaCard";
import { PercentileBar } from "@/components/scouting/PercentileBar";
import { TacticalKeysBox } from "@/components/scouting/TacticalKeysBox";

export function generateStaticParams() {
  return getTeamSummaries().map((t) => ({ slug: t.slug }));
}

export default async function TeamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = getTeamDetail(slug);
  if (!detail) notFound();
  const { summary: s, l5Summary: l5, zones, lineups, assists, roster } = detail;

  const pcts = getTeamPercentileMap(s.equipo);
  const splits = getTeamSplits(s.equipo);
  const shotQuality = getTeamShotQuality(s.equipo);
  const defZones = getDefenseZonesByTeam(s.equipo);

  const offCourtData = zones.map((z) => ({
    zone: z.Zona as import("@/lib/analytics/zones").FibaZone,
    fgPct: z["FG%"],
    diffVsLub: z["Dif_FG%_vs_LUB"],
    freqPct: z["Frec%"],
    attempts: z.Intentos,
  }));

  const defCourtData = defZones.map((d) => ({
    zone: d.zone,
    fgPct: d.oppFgPct,
    diffVsLub: d.diffOppFgVsLub,
    freqPct: d.oppFreqPct,
    attempts: d.attempts,
  }));

  // Build concise data-grounded tactical keys
  const tacticalKeys: string[] = [];
  const bestOffZone = [...zones]
    .filter((z) => z.Intentos >= 20)
    .sort((a, b) => b["Dif_FG%_vs_LUB"] - a["Dif_FG%_vs_LUB"])[0];
  if (bestOffZone) {
    tacticalKeys.push(
      `Ataque más eficiente: ${bestOffZone.Zona} (${bestOffZone["FG%"].toFixed(1)}%, ${bestOffZone["Dif_FG%_vs_LUB"] >= 0 ? "+" : ""}${bestOffZone["Dif_FG%_vs_LUB"].toFixed(1)} pp vs LUB, n=${bestOffZone.Intentos}).`
    );
  }
  const worstDefZone = [...defZones]
    .filter((z) => z.attempts >= 20)
    .sort((a, b) => b.diffOppFgVsLub - a.diffOppFgVsLub)[0];
  if (worstDefZone) {
    tacticalKeys.push(
      `Foco defensivo concedido: ${worstDefZone.zone} (${worstDefZone.oppFgPct.toFixed(1)}% rival, ${worstDefZone.diffOppFgVsLub >= 0 ? "+" : ""}${worstDefZone.diffOppFgVsLub.toFixed(1)} pp vs LUB).`
    );
  }
  if (assists[0]) {
    tacticalKeys.push(
      `Dupla principal: ${assists[0].Asistente} → ${assists[0].Anotador} (${assists[0].Asistencias} asistencias en temporada).`
    );
  }
  tacticalKeys.push(
    `Brecha mayor entre V y D: ${splits.biggestWinLossFactor.label} (${splits.biggestWinLossFactor.winValue.toFixed(1)}% en V vs ${splits.biggestWinLossFactor.lossValue.toFixed(1)}% en D).`
  );

  const deltaNet = l5.netRtg - s.netRtg;
  const deltaOrtg = l5.ortg - s.ortg;
  const deltaDrtg = l5.drtg - s.drtg;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#0F3578] pb-4">
        <div className="flex items-center gap-3.5">
          <TeamLogo team={s.equipo} slug={s.slug} size="xl" priority />
          <div>
            <Link href="/" className="no-print text-xs font-medium text-[#0F3578] hover:underline">
              ← Volver al tablero LUB
            </Link>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
              Scouting Colectivo: {s.equipo}
            </h1>
            <p className="mt-1 font-mono text-sm text-slate-600">
              Récord {s.pg}-{s.pp} ({s.pj} PJ) · {s.ptsTabla} pts tabla{s.sancion !== 0 ? ` (sanción FUBB ${s.sancion})` : ""} · Pace {s.pace.toFixed(1)} pos/PJ
            </p>
          </div>
        </div>
        <Link
          href={`/comparador?a=${s.slug}`}
          className="no-print rounded-lg border border-[#0F3578]/25 bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#0F3578] transition hover:bg-[#DBEAFE]"
        >
          Analizar Matchup con {s.equipo} →
        </Link>
      </div>

      <section className="editorial-kpis grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiDeltaCard
          label="ORtg"
          value={s.ortg.toFixed(1)}
          rankText={pcts ? `#${pcts.ortg.rank} · P${pcts.ortg.percentile}` : `#${s.rkOrtg}`}
          deltaText={`L5 ${deltaOrtg >= 0 ? "+" : ""}${deltaOrtg.toFixed(1)}`}
          deltaTone={deltaOrtg >= 1.5 ? "good" : deltaOrtg <= -1.5 ? "bad" : "neutral"}
          subText={`Shot Quality xPPS ${shotQuality.xPps.toFixed(2)}`}
        />
        <KpiDeltaCard
          label="DRtg"
          value={s.drtg.toFixed(1)}
          rankText={pcts ? `#${pcts.drtg.rank} · P${pcts.drtg.percentile}` : `#${s.rkDrtg}`}
          deltaText={`L5 ${deltaDrtg >= 0 ? "+" : ""}${deltaDrtg.toFixed(1)}`}
          deltaTone={deltaDrtg <= -1.5 ? "good" : deltaDrtg >= 1.5 ? "bad" : "neutral"}
          subText={`Shot Making ΔFG ${shotQuality.shotMakingFg >= 0 ? "+" : ""}${shotQuality.shotMakingFg.toFixed(1)} pp`}
        />
        <KpiDeltaCard
          label="Net Rating"
          value={`${s.netRtg >= 0 ? "+" : ""}${s.netRtg.toFixed(1)}`}
          rankText={pcts ? `#${pcts.netRtg.rank} · P${pcts.netRtg.percentile}` : `#${s.rkNet}`}
          deltaText={`L5 ${deltaNet >= 0 ? "+" : ""}${deltaNet.toFixed(1)}`}
          deltaTone={deltaNet >= 2 ? "good" : deltaNet <= -2 ? "bad" : "neutral"}
          subText={splits.trendAlertReason ?? "Ritmo y eficiencia estables"}
        />
        <KpiDeltaCard
          label="ATO · Pelota viva"
          value={`${s.atoPpp.toFixed(2)} PPP`}
          deltaText={s.atoPos < 10 ? "Muestra baja" : `Viva ${s.tovVivaPct.toFixed(0)}%`}
          deltaTone="neutral"
          subText={`${s.atoPts} pts / ${s.atoPos} pos tras tiempo muerto`}
        />
      </section>

      <TacticalKeysBox items={tacticalKeys} />

      {pcts && (
        <section className="print-keep rounded-xl border border-[#DCE2EA] bg-white p-4">
          <h2 className="mb-3 text-sm font-bold text-slate-900">
            Percentiles LUB 26/27 (Four Factors · verde/teal = siempre bueno)
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="mb-1 text-[11px] font-semibold uppercase text-slate-500">eFG%</div>
              <PercentileBar valueLabel={`${s.efg.toFixed(1)}%`} percentile={pcts.efg.percentile} tier={pcts.efg.tier} />
            </div>
            <div>
              <div className="mb-1 text-[11px] font-semibold uppercase text-slate-500">TOV% (inv.)</div>
              <PercentileBar valueLabel={`${s.tov.toFixed(1)}%`} percentile={pcts.tovPct.percentile} tier={pcts.tovPct.tier} />
            </div>
            <div>
              <div className="mb-1 text-[11px] font-semibold uppercase text-slate-500">ORB%</div>
              <PercentileBar valueLabel={`${s.orb.toFixed(1)}%`} percentile={pcts.orbPct.percentile} tier={pcts.orbPct.tier} />
            </div>
            <div>
              <div className="mb-1 text-[11px] font-semibold uppercase text-slate-500">FTr</div>
              <PercentileBar valueLabel={`${s.ftr.toFixed(1)}`} percentile={pcts.ftr.percentile} tier={pcts.ftr.tier} />
            </div>
          </div>
        </section>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <FibaZoneCourtSvg
          zones={offCourtData}
          title={`Ataque propio: ${s.equipo}`}
          mode="offense"
          minSample={20}
        />
        <FibaZoneCourtSvg
          zones={defCourtData}
          title={`Defensa concedida por ${s.equipo}`}
          mode="defense"
          minSample={20}
        />
      </section>

      <section
        tabIndex={0}
        role="region"
        aria-label="Splits contextuales del equipo"
        className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
      >
        <div className="border-b border-slate-200 px-4 py-2.5 text-sm font-bold">
          Splits Contextuales (ponderados) · Temporada vs L5 vs V/D vs Local/Visita vs Top/Bottom
        </div>
        <table className="w-full min-w-[540px] border-collapse text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="border-b border-slate-300 px-4 py-2 text-left font-mono text-xs text-slate-600">Split</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">PJ (V-D)</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">ORtg</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">DRtg</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">NetRtg</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">eFG%</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">TOV%</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">ORB%</th>
            </tr>
          </thead>
          <tbody>
            {[
              splits.season,
              splits.last5,
              splits.wins,
              splits.losses,
              splits.home,
              splits.away,
              splits.vsTop,
              splits.vsBottom,
            ].map((g) => (
              <tr key={g.label} className="border-b border-slate-100">
                <td className="px-4 py-2 font-medium">
                  {g.label}
                  {g.lowSample && g.games > 0 && (
                    <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      &lt;3 PJ
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-right font-mono text-slate-600">
                  {g.games} ({g.wins}-{g.losses})
                </td>
                <td className="px-3 py-2 text-right font-mono">{g.games > 0 ? g.metrics.ortg.toFixed(1) : "—"}</td>
                <td className="px-3 py-2 text-right font-mono">{g.games > 0 ? g.metrics.drtg.toFixed(1) : "—"}</td>
                <td className={`px-3 py-2 text-right font-mono font-semibold ${g.metrics.netRtg >= 0 ? "text-[#0F766E]" : "text-[#B91C1C]"}`}>
                  {g.games > 0 ? `${g.metrics.netRtg >= 0 ? "+" : ""}${g.metrics.netRtg.toFixed(1)}` : "—"}
                </td>
                <td className="px-3 py-2 text-right font-mono">{g.games > 0 ? `${g.metrics.efgPct.toFixed(1)}%` : "—"}</td>
                <td className="px-3 py-2 text-right font-mono">{g.games > 0 ? `${g.metrics.tovPct.toFixed(1)}%` : "—"}</td>
                <td className="px-3 py-2 text-right font-mono">{g.games > 0 ? `${g.metrics.orbPct.toFixed(1)}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500">
          Top/Bottom 50% basado en tabla deportiva LUB (sanciones administrativas FUBB: {splits.sanctionsApplied.join(", ")}).
          Shot Quality: {shotQuality.quadrantLabel}.
        </p>
      </section>

      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-2.5 text-sm font-bold">
          Four Factors: Temporada vs. Últimos {l5.n} PJ
        </div>
        <table className="w-full border-collapse text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="border-b border-slate-300 px-4 py-2 text-left font-mono text-xs text-slate-600">Tramo</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">eFG%</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">TOV%</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">ORB%</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">DRB%</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">FTr</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">3PAr</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">AST%</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-100">
              <td className="px-4 py-2 font-semibold">Temporada</td>
              <td className="px-3 py-2 text-right font-mono">{s.efg.toFixed(1)}% (#{s.rkEfg})</td>
              <td className="px-3 py-2 text-right font-mono">{s.tov.toFixed(1)}% (#{s.rkTov})</td>
              <td className="px-3 py-2 text-right font-mono">{s.orb.toFixed(1)}% (#{s.rkOrb})</td>
              <td className="px-3 py-2 text-right font-mono">{s.drb.toFixed(1)}% (#{s.rkDrb})</td>
              <td className="px-3 py-2 text-right font-mono">{s.ftr.toFixed(1)} (#{s.rkFtr})</td>
              <td className="px-3 py-2 text-right font-mono">{s.p3ar.toFixed(1)}%</td>
              <td className="px-3 py-2 text-right font-mono">{s.ast.toFixed(1)}%</td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-semibold text-slate-600">Últimos {l5.n} PJ</td>
              <td className="px-3 py-2 text-right font-mono text-slate-700">{l5.efg.toFixed(1)}%</td>
              <td className="px-3 py-2 text-right font-mono text-slate-700">{l5.tov.toFixed(1)}%</td>
              <td className="px-3 py-2 text-right font-mono text-slate-700">{l5.orb.toFixed(1)}%</td>
              <td className="px-3 py-2 text-right font-mono text-slate-700">{l5.drb.toFixed(1)}%</td>
              <td className="px-3 py-2 text-right font-mono text-slate-700">{l5.ftr.toFixed(1)}</td>
              <td className="px-3 py-2 text-right font-mono text-slate-700">{l5.p3ar.toFixed(1)}%</td>
              <td className="px-3 py-2 text-right font-mono text-slate-700">{l5.ast.toFixed(1)}%</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-2.5 text-sm font-bold">
          5 zonas FIBA vs. media LUB
        </div>
        <table className="w-full border-collapse text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="border-b border-slate-300 px-4 py-2 text-left font-mono text-xs text-slate-600">Zona</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">Conv/Int</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">Frec% (LUB)</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">FG% Equipo</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">FG% LUB</th>
              <th className="border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-600">Dif</th>
            </tr>
          </thead>
          <tbody>
            {zones.map((z) => (
              <tr key={z.Zona} className="border-b border-slate-100">
                <td className="px-4 py-2 font-medium">{z.Zona}</td>
                <td className="px-3 py-2 text-right font-mono">{z.Convertidos}/{z.Intentos}</td>
                <td className="px-3 py-2 text-right font-mono text-slate-600">{z["Frec%"].toFixed(1)}% ({z["Frec_Liga%"].toFixed(1)}%)</td>
                <td className="px-3 py-2 text-right font-mono font-semibold">{z["FG%"].toFixed(1)}%</td>
                <td className="px-3 py-2 text-right font-mono text-slate-500">{z["FG_Liga%"].toFixed(1)}%</td>
                <td className={`px-3 py-2 text-right font-mono font-semibold ${z["Dif_FG%_vs_LUB"] >= 0 ? "text-[#0F3578]" : "text-[#B91C1C]"}`}>
                  {z["Dif_FG%_vs_LUB"] >= 0 ? "+" : ""}{z["Dif_FG%_vs_LUB"].toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Quintetos (stints)</h2>
        <LineupsTable lineups={lineups} />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div
          tabIndex={0}
          role="region"
          aria-label="Rotación principal del equipo"
          className="overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-2"
        >
          <div className="border-b border-slate-200 px-4 py-2.5 text-sm font-bold">
            Rotación principal (clic para ficha individual)
          </div>
          <table className="w-full min-w-[540px] border-collapse text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="sticky-col-shadow sticky left-0 z-10 border-b border-slate-300 bg-slate-50 px-3 py-2 text-left font-mono text-xs text-slate-600">Jugador</th>
                <th className="border-b border-slate-300 px-2 py-2 text-right font-mono text-xs text-slate-600">PJ</th>
                <th className="border-b border-slate-300 px-2 py-2 text-right font-mono text-xs text-slate-600">MIN</th>
                <th className="border-b border-slate-300 px-2 py-2 text-right font-mono text-xs text-slate-600">PTS</th>
                <th className="border-b border-slate-300 px-2 py-2 text-right font-mono text-xs text-slate-600">REB</th>
                <th className="border-b border-slate-300 px-2 py-2 text-right font-mono text-xs text-slate-600">AST</th>
                <th className="border-b border-slate-300 px-2 py-2 text-right font-mono text-xs text-slate-600">TS%</th>
                <th className="border-b border-slate-300 px-2 py-2 text-right font-mono text-xs text-slate-600">EFF</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((p) => (
                <tr key={p.slug} className="group border-b border-slate-100 hover:bg-slate-50">
                  <td className="sticky-col-shadow sticky left-0 bg-white px-3 py-2 group-hover:bg-slate-50">
                    <div className="flex items-center gap-2">
                      {p.photoUrl ? (
                        <img
                          src={p.photoUrl}
                          alt={p.jugador}
                          width={28}
                          height={28}
                          loading="lazy"
                          className="h-7 w-7 shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover object-top"
                        />
                      ) : (
                        <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-[10px] font-bold text-slate-500">
                          {p.jugador
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((w) => w[0]?.toUpperCase() ?? "")
                            .join("")}
                        </span>
                      )}
                      <div className="min-w-0">
                        <span className="mr-1.5 font-mono text-xs text-slate-400">#{p.camiseta}</span>
                        <Link
                          href={`/jugadores/${s.slug}/${p.slug}`}
                          className="font-semibold text-[#0F3578] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] rounded"
                        >
                          {p.jugador}
                        </Link>
                        <span className="ml-1.5 text-xs text-slate-500">{p.posicion}</span>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums">{p.pj}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums">{p.min.toFixed(1)}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono font-semibold tabular-nums">{p.pts.toFixed(1)}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums">{p.reb.toFixed(1)}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums">{p.ast.toFixed(1)}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono tabular-nums">{p.ts.toFixed(1)}%</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono font-semibold tabular-nums">{p.eff.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Top duplas de asistencia"
          className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
        >
          <div className="border-b border-slate-200 px-4 py-2.5 text-sm font-bold">
            Top duplas (Asistente → Anotador)
          </div>
          <table className="w-full border-collapse text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="border-b border-slate-300 px-3 py-2 text-left text-xs text-slate-600">Conexión</th>
                <th className="border-b border-slate-300 px-2 py-2 text-right font-mono text-xs text-slate-600">AST</th>
                <th className="border-b border-slate-300 px-2 py-2 text-right font-mono text-xs text-slate-600">2P/3P</th>
              </tr>
            </thead>
            <tbody>
              {assists.map((a, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="px-3 py-2 text-xs">
                    {a.Asistente} → <strong>{a.Anotador}</strong>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono font-semibold tabular-nums">{a.Asistencias}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono text-xs tabular-nums text-slate-500">
                    {a["2PT"]}/{a["3PT"]}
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
