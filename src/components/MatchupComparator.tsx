"use client";

import { startTransition, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { TeamLogo } from "@/components/TeamLogo";
import type { PartidoRow, TeamSummary, ZonaEquipoRow } from "@/lib/types";
import { formatFecha } from "@/lib/utils";

export function MatchupComparator({
  teams,
  zones,
  partidos,
}: {
  teams: TeamSummary[];
  zones: ZonaEquipoRow[];
  partidos: PartidoRow[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const defaultA = teams[0]?.slug ?? "";
  const defaultB =
    teams.find((t) => t.slug !== defaultA)?.slug ?? defaultA;

  const slugA = searchParams.get("a") || defaultA;
  const slugB = searchParams.get("b") || defaultB;

  const teamA = useMemo(() => teams.find((t) => t.slug === slugA) ?? teams[0], [teams, slugA]);
  const teamB = useMemo(
    () =>
      teams.find((t) => t.slug === slugB && t.slug !== teamA?.slug) ??
      teams.find((t) => t.slug !== teamA?.slug) ??
      teams[0],
    [teams, slugB, teamA]
  );

  function updatePair(nextA: string, nextB: string) {
    const params = new URLSearchParams();
    params.set("a", nextA);
    params.set("b", nextB);
    startTransition(() => {
      router.replace(`/comparador?${params.toString()}`, { scroll: false });
    });
  }

  function swapTeams() {
    updatePair(teamB.slug, teamA.slug);
  }

  const rows: Array<{ label: string; a: number; b: number; suffix?: string; lowerBetter?: boolean }> = [
    { label: "Rating Ofensivo (ORtg)", a: teamA.ortg, b: teamB.ortg },
    { label: "Rating Defensivo (DRtg)", a: teamA.drtg, b: teamB.drtg, lowerBetter: true },
    { label: "Net Rating", a: teamA.netRtg, b: teamB.netRtg },
    { label: "eFG%", a: teamA.efg, b: teamB.efg, suffix: "%" },
    { label: "TOV% (menor es mejor)", a: teamA.tov, b: teamB.tov, suffix: "%", lowerBetter: true },
    { label: "ORB%", a: teamA.orb, b: teamB.orb, suffix: "%" },
    { label: "DRB%", a: teamA.drb, b: teamB.drb, suffix: "%" },
    { label: "FTr (TL / TC)", a: teamA.ftr, b: teamB.ftr },
    { label: "3PAr (% de triples)", a: teamA.p3ar, b: teamB.p3ar, suffix: "%" },
    { label: "Ritmo (Pace)", a: teamA.pace, b: teamB.pace },
    { label: "ATO (PPP tras tiempo muerto)", a: teamA.atoPpp, b: teamB.atoPpp },
    { label: "Clutch ±", a: teamA.clutchPm, b: teamB.clutchPm },
  ];

  const zoneNames = useMemo(
    () => Array.from(new Set(zones.map((z) => z.Zona))),
    [zones]
  );

  const h2h = useMemo(
    () =>
      partidos.filter(
        (p) =>
          (p.Local === teamA.equipo && p.Visitante === teamB.equipo) ||
          (p.Local === teamB.equipo && p.Visitante === teamA.equipo)
      ),
    [partidos, teamA, teamB]
  );

  return (
    <div className="space-y-8">
      <div className="no-print grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex sm:flex-wrap sm:gap-3 sm:p-4">
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="team-a-select" className="font-mono text-xs text-slate-600">
            Equipo A
          </label>
          <select
            id="team-a-select"
            name="team-a"
            value={teamA.slug}
            onChange={(e) => updatePair(e.target.value, teamB.slug)}
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-semibold text-[#0F3578] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] sm:w-auto sm:min-w-[180px] sm:px-3"
          >
            {teams.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.equipo}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={swapTeams}
          aria-label="Intercambiar Equipo A y Equipo B"
          title="Intercambiar equipos"
          className="btn-press inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:border-[#0F3578] hover:text-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
        >
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="team-b-select" className="font-mono text-xs text-slate-600">
            Equipo B
          </label>
          <select
            id="team-b-select"
            name="team-b"
            value={teamB.slug}
            onChange={(e) => updatePair(teamA.slug, e.target.value)}
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-semibold text-[#B91C1C] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] sm:w-auto sm:min-w-[180px] sm:px-3"
          >
            {teams.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.equipo}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section
        tabIndex={0}
        role="region"
        aria-label="Comparativa estadística entre ambos equipos"
        className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
      >
        <table className="w-full border-collapse text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="border-b-2 border-slate-900 px-3 py-2.5 text-right font-mono text-xs text-[#0F3578] sm:px-4">
                <Link
                  href={`/equipos/${teamA.slug}`}
                  className="inline-flex items-center justify-end gap-1.5 rounded hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
                >
                  <span>{teamA.equipo}</span>
                  <TeamLogo team={teamA.equipo} slug={teamA.slug} size="sm" />
                </Link>
              </th>
              <th className="border-b-2 border-slate-900 px-2.5 py-2.5 text-center font-mono text-xs text-slate-600 sm:px-4">
                Métrica
              </th>
              <th className="border-b-2 border-slate-900 px-3 py-2.5 text-left font-mono text-xs text-[#B91C1C] sm:px-4">
                <Link
                  href={`/equipos/${teamB.slug}`}
                  className="inline-flex items-center gap-1.5 rounded hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                >
                  <TeamLogo team={teamB.equipo} slug={teamB.slug} size="sm" />
                  <span>{teamB.equipo}</span>
                </Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const aWins = r.lowerBetter ? r.a < r.b : r.a > r.b;
              const bWins = r.lowerBetter ? r.b < r.a : r.b > r.a;
              const s = r.suffix ?? "";
              return (
                <tr key={r.label} className="border-b border-slate-100 transition-colors duration-150 hover:bg-slate-50/70">
                  <td
                    className={`whitespace-nowrap px-3 py-2.5 text-right font-mono tabular-nums sm:px-4 ${
                      aWins ? "font-bold text-[#0F3578]" : "text-slate-600"
                    }`}
                  >
                    {r.a.toFixed(r.label.startsWith("ATO") ? 2 : 1)}
                    {s}
                  </td>
                  <td className="px-2.5 py-2.5 text-center text-xs font-medium text-slate-700 sm:px-4">
                    {r.label}
                  </td>
                  <td
                    className={`whitespace-nowrap px-3 py-2.5 text-left font-mono tabular-nums sm:px-4 ${
                      bWins ? "font-bold text-[#B91C1C]" : "text-slate-600"
                    }`}
                  >
                    {r.b.toFixed(r.label.startsWith("ATO") ? 2 : 1)}
                    {s}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section
        tabIndex={0}
        role="region"
        aria-label="Eficiencia por zona FIBA entre ambos equipos"
        className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
      >
        <div className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">
          Eficiencia por zona FIBA (FG% · Frecuencia)
        </div>
        <table className="w-full border-collapse text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="border-b border-slate-300 px-3 py-2 text-left text-xs text-slate-600 sm:px-4">Zona</th>
              <th className="whitespace-nowrap border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-[#0F3578] sm:px-4">{teamA.equipo}</th>
              <th className="whitespace-nowrap border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-slate-500 sm:px-4">LUB</th>
              <th className="whitespace-nowrap border-b border-slate-300 px-3 py-2 text-right font-mono text-xs text-[#B91C1C] sm:px-4">{teamB.equipo}</th>
            </tr>
          </thead>
          <tbody>
            {zoneNames.map((zn) => {
              const za = zones.find((z) => z.Equipo === teamA.equipo && z.Zona === zn);
              const zb = zones.find((z) => z.Equipo === teamB.equipo && z.Zona === zn);
              return (
                <tr key={zn} className="border-b border-slate-100 transition-colors duration-150 hover:bg-slate-50/70">
                  <td className="px-3 py-2 text-xs text-slate-800 sm:px-4 sm:text-sm">{zn}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-xs tabular-nums text-slate-800 sm:px-4 sm:text-sm">
                    {za ? `${za["FG%"].toFixed(1)}% (${za["Frec%"].toFixed(1)}%)` : "—"}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-xs tabular-nums text-slate-500 sm:px-4 sm:text-sm">
                    {za ? `${za["FG_Liga%"].toFixed(1)}%` : zb ? `${zb["FG_Liga%"].toFixed(1)}%` : "—"}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-xs tabular-nums text-slate-800 sm:px-4 sm:text-sm">
                    {zb ? `${zb["FG%"].toFixed(1)}% (${zb["Frec%"].toFixed(1)}%)` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Antecedentes directos en LUB 26/27</h2>
        {h2h.length === 0 ? (
          <p className="text-sm text-slate-500">Todavía no se enfrentaron en los partidos finalizados.</p>
        ) : (
          <div className="space-y-2">
            {h2h.map((p) => (
              <div
                key={p.ID_Partido}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
              >
                <span className="font-mono text-xs text-slate-500">
                  {formatFecha(p.Fecha)} · {p.Sede}
                </span>
                <span className="font-semibold text-slate-900">
                  {p.Local} {p.PTS_Local} – {p.PTS_Visitante} {p.Visitante}
                </span>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  Parciales: {p.Q1_Local}-{p.Q1_Visita} / {p.Q2_Local}-{p.Q2_Visita} / {p.Q3_Local}-{p.Q3_Visita} / {p.Q4_Local}-{p.Q4_Visita}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
