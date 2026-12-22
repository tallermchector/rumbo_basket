"use client";

import Link from "next/link";
import { useMemo } from "react";
import { TeamLogo } from "@/components/TeamLogo";
import type { TeamSummary } from "@/lib/types";

interface LedgerMetric {
  label: string;
  avgLabel: string;
  leaderTeam: string;
  leaderSlug: string;
  leaderLabel: string;
  ratio: number; // average position vs leader/max range (0.15..1)
}

export function DashboardGrid({ teams }: { teams: TeamSummary[] }) {
  const { leader, metrics } = useMemo(() => {
    const n = teams.length || 1;
    const avg = (fn: (t: TeamSummary) => number) =>
      teams.reduce((s, t) => s + fn(t), 0) / n;

    const bestNet = teams.reduce((a, b) => (b.netRtg > a.netRtg ? b : a));
    const bestOrtg = teams.reduce((a, b) => (b.ortg > a.ortg ? b : a));
    const bestDrtg = teams.reduce((a, b) => (b.drtg < a.drtg ? b : a));
    const bestEfg = teams.reduce((a, b) => (b.efg > a.efg ? b : a));
    const bestTov = teams.reduce((a, b) => (b.tov < a.tov ? b : a));

    const worstOrtg = Math.min(...teams.map((t) => t.ortg));
    const worstDrtg = Math.max(...teams.map((t) => t.drtg));
    const worstEfg = Math.min(...teams.map((t) => t.efg));
    const worstTov = Math.max(...teams.map((t) => t.tov));

    const norm = (val: number, min: number, max: number) =>
      max === min ? 0.5 : Math.max(0.08, Math.min(1, (val - min) / (max - min)));

    const list: LedgerMetric[] = [
      {
        label: "Eficiencia ofensiva (ORtg)",
        avgLabel: avg((t) => t.ortg).toFixed(1),
        leaderTeam: bestOrtg.equipo,
        leaderSlug: bestOrtg.slug,
        leaderLabel: bestOrtg.ortg.toFixed(1),
        ratio: norm(avg((t) => t.ortg), worstOrtg, bestOrtg.ortg),
      },
      {
        label: "Eficiencia defensiva (DRtg)",
        avgLabel: avg((t) => t.drtg).toFixed(1),
        leaderTeam: bestDrtg.equipo,
        leaderSlug: bestDrtg.slug,
        leaderLabel: bestDrtg.drtg.toFixed(1),
        ratio: norm(worstDrtg - avg((t) => t.drtg), 0, worstDrtg - bestDrtg.drtg),
      },
      {
        label: "Tiro efectivo (eFG%)",
        avgLabel: `${avg((t) => t.efg).toFixed(1)}%`,
        leaderTeam: bestEfg.equipo,
        leaderSlug: bestEfg.slug,
        leaderLabel: `${bestEfg.efg.toFixed(1)}%`,
        ratio: norm(avg((t) => t.efg), worstEfg, bestEfg.efg),
      },
      {
        label: "Pérdidas (TOV%)",
        avgLabel: `${avg((t) => t.tov).toFixed(1)}%`,
        leaderTeam: bestTov.equipo,
        leaderSlug: bestTov.slug,
        leaderLabel: `${bestTov.tov.toFixed(1)}%`,
        ratio: norm(worstTov - avg((t) => t.tov), 0, worstTov - bestTov.tov),
      },
    ];

    return { leader: bestNet, metrics: list };
  }, [teams]);

  return (
    <section
      id="kpis"
      aria-label="Resumen de eficiencia de la liga"
      className="flex h-full flex-col justify-between rounded-xl border border-[#DCE2EA] bg-white p-4 sm:p-5"
    >
      {/* Líder global en NetRtg */}
      <div className="flex items-end justify-between gap-3 border-b-2 border-slate-900 pb-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <TeamLogo team={leader.equipo} slug={leader.slug} size="lg" priority />
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              Líder de eficiencia neta
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <Link
                href={`/equipos/${leader.slug}`}
                className="truncate rounded font-display text-2xl font-extrabold leading-none tracking-tight text-slate-900 transition-colors duration-150 hover:text-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] sm:text-3xl"
              >
                {leader.equipo}
              </Link>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {leader.pg}-{leader.pp}
              </span>
            </div>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div
            className={`font-display text-2xl font-extrabold leading-none tabular-nums sm:text-3xl ${
              leader.netRtg >= 0 ? "text-[#0F3578]" : "text-[#B91C1C]"
            }`}
          >
            {leader.netRtg >= 0 ? "+" : ""}
            {leader.netRtg.toFixed(1)}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">
            NetRtg
          </div>
        </div>
      </div>

      {/* Ledger de promedios vs líder */}
      <ul className="mt-1 divide-y divide-slate-100">
        {metrics.map((m) => (
          <li key={m.label} className="py-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                {m.label}
              </span>
              <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
                {m.avgLabel}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-3">
              <div
                className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"
                aria-hidden="true"
              >
                <div
                  className="bar-scale h-full w-full origin-left rounded-full bg-[#0F3578]"
                  style={{ transform: `scaleX(${m.ratio})` }}
                />
              </div>
              <Link
                href={`/equipos/${m.leaderSlug}`}
                className="shrink-0 rounded text-[11px] text-slate-600 transition-colors duration-150 hover:text-[#0F3578] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
              >
                <span className="font-medium">{m.leaderTeam}</span>{" "}
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {m.leaderLabel}
                </span>
              </Link>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
        La barra muestra dónde cae el promedio LUB respecto del rango completo entre equipos.
      </p>
    </section>
  );
}
