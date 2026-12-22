import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllPlayerPaths, getPlayerDetail } from "@/lib/data";
import {
  getPlayerArchetype,
  getPlayerOnOff,
  getPlayerShotQuality,
} from "@/lib/data/advanced";
import { ShotChartFiba } from "@/components/ShotChartFiba";
import { TeamLogo } from "@/components/TeamLogo";
import { ArchetypeBadge } from "@/components/scouting/ArchetypeBadge";
import { KpiDeltaCard } from "@/components/scouting/KpiDeltaCard";
import { formatFecha } from "@/lib/utils";

export function generateStaticParams() {
  return getAllPlayerPaths();
}

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ equipo: string; slug: string }>;
}) {
  const { equipo, slug } = await params;
  const p = getPlayerDetail(equipo, slug);
  if (!p) notFound();

  const archetype = getPlayerArchetype(p.equipo, p.jugador);
  const shotQuality = getPlayerShotQuality(p.equipo, p.jugador);
  const onOff = getPlayerOnOff(p.equipo, p.jugador);
  const low3pa = p.season.totals.p3a > 0 && p.season.totals.p3a < 50;
  const initials = p.jugador
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  const hasScoringSplits =
    p.season.ptsPintura > 0 || p.season.pts2daOp > 0 || p.season.ptsContra > 0;

  return (
    <div className="space-y-6">
      <div className="border-b-2 border-[#0F3578] pb-4">
        <Link href={`/equipos/${p.teamSlug}`} className="no-print text-xs font-medium text-[#0F3578] hover:underline">
          ← Volver a {p.equipo}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          {p.photoUrl ? (
            <img
              src={p.photoUrl}
              alt={p.jugador}
              width={80}
              height={80}
              fetchPriority="high"
              className="h-16 w-16 shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover object-top sm:h-20 sm:w-20"
            />
          ) : (
            <div aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-[#0F3578]/10 font-mono text-xl font-bold text-[#0F3578] sm:h-20 sm:w-20">
              {initials || "RB"}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {p.jugador}
              </h1>
              <ArchetypeBadge archetype={archetype} />
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-sm text-slate-600">
              <TeamLogo team={p.equipo} slug={p.teamSlug} size="xs" priority />
              <span>
                {p.equipo} · Posición: {p.posicion} · Dorsal #{p.camiseta} · {p.pj} PJ · {p.season.min.toFixed(1)} MIN/PJ · Plus/Minus {p.pmAvg >= 0 ? "+" : ""}{p.pmAvg.toFixed(1)}
              </span>
            </p>
            {(p.profile || hasScoringSplits) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                {p.profile?.nacionalidad && <span>{p.profile.nacionalidad}</span>}
                {p.profile?.altura && <span>Altura: {p.profile.altura}</span>}
                {p.profile?.fechaNacimiento && <span>Nac.: {p.profile.fechaNacimiento}</span>}
                {hasScoringSplits && (
                  <span className="font-mono text-[11px] text-slate-600">
                    Pintura {p.season.ptsPintura.toFixed(1)} · 2da Op. {p.season.pts2daOp.toFixed(1)} · Contraataque {p.season.ptsContra.toFixed(1)}
                  </span>
                )}
                {p.profile?.urlPerfil && (
                  <a
                    href={p.profile.urlPerfil}
                    target="_blank"
                    rel="noreferrer"
                    className="no-print font-medium text-[#0F3578] hover:underline"
                  >
                    Perfil FUBB ↗
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
        {low3pa && (
          <p className="mt-2 inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
            ⚠ {p.season.totals.p3a} 3PA (&lt;50 intentos: posible regresión a la media)
          </p>
        )}
      </div>

      <section className="editorial-kpis grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
        <KpiDeltaCard label="PTS / 40" value={p.per40.pts.toFixed(1)} subText={`${p.season.pts.toFixed(1)} PTS/PJ`} />
        <KpiDeltaCard label="REB / 40" value={p.per40.reb.toFixed(1)} subText={`${p.season.reb.toFixed(1)} REB/PJ`} />
        <KpiDeltaCard label="AST / 40" value={p.per40.ast.toFixed(1)} subText={`${p.season.ast.toFixed(1)} AST/PJ`} />
        <KpiDeltaCard
          label="TS% · Shot Making"
          value={`${p.advanced.ts.toFixed(1)}%`}
          deltaText={`ΔFG ${shotQuality.shotMakingFg >= 0 ? "+" : ""}${shotQuality.shotMakingFg.toFixed(1)}`}
          deltaTone={shotQuality.shotMakingFg >= 2 ? "good" : shotQuality.shotMakingFg <= -2 ? "bad" : "neutral"}
          subText={`xFG% ${shotQuality.xFgPct.toFixed(1)}% · ${shotQuality.pointsOverExpected >= 0 ? "+" : ""}${shotQuality.pointsOverExpected.toFixed(1)} pts s/esp`}
        />
        <KpiDeltaCard
          label={onOff && !onOff.lowSample ? "On/Off ΔNet" : "EFF / PJ"}
          value={
            onOff && !onOff.lowSample
              ? `${onOff.deltaNetRtg >= 0 ? "+" : ""}${onOff.deltaNetRtg.toFixed(1)}`
              : p.season.eff.toFixed(1)
          }
          deltaText={onOff?.lowSample ? "Muestra baja" : onOff?.collinearWarning ? "Alta colinealidad" : undefined}
          deltaTone={
            onOff && !onOff.lowSample
              ? onOff.deltaNetRtg >= 2
                ? "good"
                : onOff.deltaNetRtg <= -2
                  ? "bad"
                  : "neutral"
              : "neutral"
          }
          subText={
            onOff
              ? `On ${onOff.possOn.toFixed(0)} / Off ${onOff.possOff.toFixed(0)} pos`
              : `L5: ${p.last5.eff.toFixed(1)} EFF/PJ`
          }
        />
      </section>

      <section
        tabIndex={0}
        role="region"
        aria-label="Estadísticas de temporada, últimos 5 partidos y Per-40"
        className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
      >
        <table className="w-full min-w-[580px] border-collapse text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="border-b-2 border-slate-900 px-3 py-2 text-left font-mono text-xs text-slate-600">Tramo</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">PJ</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">MIN</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">PTS</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">2P%</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">3P%</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">TL%</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">REB</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">AST</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">TOV</th>
              <th className="border-b-2 border-slate-900 px-2 py-2 text-right font-mono text-xs text-slate-600">EFF</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-100">
              <td className="px-3 py-2 font-semibold">Temporada</td>
              <td className="px-2 py-2 text-right font-mono">{p.pj}</td>
              <td className="px-2 py-2 text-right font-mono">{p.season.min.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono font-semibold">{p.season.pts.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">{p.season.p2Pct.toFixed(1)}%</td>
              <td className="px-2 py-2 text-right font-mono">{p.season.p3Pct.toFixed(1)}%</td>
              <td className="px-2 py-2 text-right font-mono">{p.season.tlPct.toFixed(1)}%</td>
              <td className="px-2 py-2 text-right font-mono">{p.season.reb.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">{p.season.ast.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">{p.season.tov.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono font-semibold">{p.season.eff.toFixed(1)}</td>
            </tr>
            <tr className="border-b border-slate-100">
              <td className="px-3 py-2 font-semibold text-slate-700">Últimos {p.last5.n} PJ</td>
              <td className="px-2 py-2 text-right font-mono">{p.last5.n}</td>
              <td className="px-2 py-2 text-right font-mono">{p.last5.min.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">{p.last5.pts.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">{p.last5.p2Pct.toFixed(1)}%</td>
              <td className="px-2 py-2 text-right font-mono">{p.last5.p3Pct.toFixed(1)}%</td>
              <td className="px-2 py-2 text-right font-mono">{p.last5.tlPct.toFixed(1)}%</td>
              <td className="px-2 py-2 text-right font-mono">{p.last5.reb.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">{p.last5.ast.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">{p.last5.tov.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono font-semibold">{p.last5.eff.toFixed(1)}</td>
            </tr>
            <tr>
              <td className="px-3 py-2 font-semibold text-[#0F3578]">Per-40 min</td>
              <td className="px-2 py-2 text-right font-mono">—</td>
              <td className="px-2 py-2 text-right font-mono">40.0</td>
              <td className="px-2 py-2 text-right font-mono font-semibold">{p.per40.pts.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">—</td>
              <td className="px-2 py-2 text-right font-mono">—</td>
              <td className="px-2 py-2 text-right font-mono">—</td>
              <td className="px-2 py-2 text-right font-mono">{p.per40.reb.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">{p.per40.ast.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono">{p.per40.tov.toFixed(1)}</td>
              <td className="px-2 py-2 text-right font-mono font-semibold">{p.per40.eff.toFixed(1)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Avanzadas y tiro asistido (sin garbage time)</h2>
          <table className="w-full text-sm">
            <tbody>
              <tr className="border-b border-slate-100"><td className="py-1.5">eFG% / TS%</td><td className="py-1.5 text-right font-mono font-semibold">{p.advanced.efg.toFixed(1)}% / {p.advanced.ts.toFixed(1)}%</td></tr>
              <tr className="border-b border-slate-100"><td className="py-1.5">FTr / 3PAr</td><td className="py-1.5 text-right font-mono">{p.advanced.ftr.toFixed(1)} / {p.advanced.p3ar.toFixed(1)}%</td></tr>
              <tr className="border-b border-slate-100"><td className="py-1.5">TOV% / AST:BP</td><td className="py-1.5 text-right font-mono">{p.advanced.tovPct.toFixed(1)}% / {p.advanced.astBp.toFixed(2)}</td></tr>
              <tr className="border-b border-slate-100"><td className="py-1.5">PPT (pts por tiro campo)</td><td className="py-1.5 text-right font-mono">{p.advanced.ppt.toFixed(2)}</td></tr>
              <tr className="border-b border-slate-100"><td className="py-1.5">2P asistidos</td><td className="py-1.5 text-right font-mono">{p.assisted ? `${p.assisted["2P_Asist"]}/${p.assisted["2P_Conv"]} (${p.assisted["2P_Asist%"].toFixed(1)}%)` : "—"}</td></tr>
              <tr><td className="py-1.5">3P asistidos</td><td className="py-1.5 text-right font-mono">{p.assisted ? `${p.assisted["3P_Asist"]}/${p.assisted["3P_Conv"]} (${p.assisted["3P_Asist%"].toFixed(1)}%)` : "—"}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Récords en un partido</h2>
          <table className="w-full text-sm">
            <tbody>
              {p.records.map((r) => (
                <tr key={r.label} className="border-b border-slate-100 last:border-0">
                  <td className="py-1.5">{r.label}</td>
                  <td className="py-1.5 text-right font-mono font-semibold">{r.val}</td>
                  <td className="py-1.5 pl-3 text-right text-xs text-slate-500">{r.rival} ({formatFecha(r.fecha)})</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Mapa de tiros interactivo (5 zonas FIBA)</h2>
        <ShotChartFiba shots={p.shots} />
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 print-keep">
        <div className="rounded-lg border border-slate-200 border-t-4 border-t-[#0F3578] bg-white p-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#0F3578]">Fortalezas</h3>
          <ul className="list-disc space-y-1 pl-4 text-sm text-slate-700">{p.swot.fort.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="rounded-lg border border-slate-200 border-t-4 border-t-[#0F3578] bg-white p-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#0F3578]">Oportunidades</h3>
          <ul className="list-disc space-y-1 pl-4 text-sm text-slate-700">{p.swot.opo.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="rounded-lg border border-slate-200 border-t-4 border-t-[#B91C1C] bg-white p-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#B91C1C]">Debilidades</h3>
          <ul className="list-disc space-y-1 pl-4 text-sm text-slate-700">{p.swot.deb.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="rounded-lg border border-slate-200 border-t-4 border-t-[#B91C1C] bg-white p-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#B91C1C]">Amenazas</h3>
          <ul className="list-disc space-y-1 pl-4 text-sm text-slate-700">{p.swot.ame.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </section>

      {p.similar.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-slate-50 p-4 print-keep">
          <h2 className="mb-2 text-sm font-bold text-slate-900">Perfiles estadísticamente similares en la LUB 26/27</h2>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {p.similar.map((s) => (
              <li key={`${s.equipo}-${s.jugador}`}>
                <Link href={`/jugadores/${s.teamSlug}/${s.slug}`} className="font-semibold text-[#0F3578] hover:underline">
                  {s.jugador}
                </Link>{" "}
                <span className="text-slate-500">({s.equipo})</span> —{" "}
                <span className="font-mono text-xs">
                  {s.pts40.toFixed(1)} PTS/40 · {s.reb40.toFixed(1)} REB/40 · {s.ast40.toFixed(1)} AST/40 · {s.ts.toFixed(1)}% TS%
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
