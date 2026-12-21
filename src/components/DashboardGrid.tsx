"use client";

import { useMemo } from "react";
import { TrendingUp, TrendingDown, Activity, ShieldAlert } from "lucide-react";
import type { TeamSummary } from "@/lib/types";
import { KpiDeltaCard } from "@/components/scouting/KpiDeltaCard";

type LeagueKpi = {
  label: string;
  value: string;
  rankText?: string;
  deltaText?: string;
  deltaTone?: "good" | "bad" | "neutral";
  subText?: string;
  icon: React.ElementType;
};

export function DashboardGrid({ teams }: { teams: TeamSummary[] }) {
  const kpis = useMemo<LeagueKpi[]>(() => {
    const n = teams.length || 1;
    const avg = (fn: (t: TeamSummary) => number) =>
      teams.reduce((s, t) => s + fn(t), 0) / n;

    const bestNet = teams.reduce((a, b) => (b.netRtg > a.netRtg ? b : a));
    const bestOrtg = teams.reduce((a, b) => (b.ortg > a.ortg ? b : a));
    const bestEfg = teams.reduce((a, b) => (b.efg > a.efg ? b : a));
    const bestTov = teams.reduce((a, b) => (b.tov < a.tov ? b : a));

    return [
      {
        label: "Eficiencia ofensiva (promedio)",
        value: avg((t) => t.ortg).toFixed(1),
        icon: TrendingUp,
        subText: `Líder: ${bestOrtg.equipo} (${bestOrtg.ortg.toFixed(1)})`,
      },
      {
        label: "Eficiencia defensiva (promedio)",
        value: avg((t) => t.drtg).toFixed(1),
        icon: ShieldAlert,
        subText: `Mejor: ${bestNet.equipo} (${bestNet.drtg.toFixed(1)})`,
        deltaTone: "neutral",
      },
      {
        label: "eFG% de la liga",
        value: `${avg((t) => t.efg).toFixed(1)}%`,
        icon: Activity,
        subText: `Mejor tiro: ${bestEfg.equipo} (${bestEfg.efg.toFixed(1)}%)`,
      },
      {
        label: "Pérdidas (TOV% promedio)",
        value: `${avg((t) => t.tov).toFixed(1)}%`,
        icon: TrendingDown,
        subText: `Menos pérdidas: ${bestTov.equipo} (${bestTov.tov.toFixed(1)}%)`,
        deltaTone: "neutral",
      },
    ];
  }, [teams]);

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 editorial-kpis" id="kpis">
      {kpis.map((k) => (
        <KpiDeltaCard
          key={k.label}
          label={k.label}
          value={k.value}
          subText={k.subText}
          icon={k.icon}
        />
      ))}
    </section>
  );
}
