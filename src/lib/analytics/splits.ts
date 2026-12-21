/**
 * Capa 4: Splits Contextuales y Forma Reciente (V vs D, Local vs Visita,
 * vs Top 50% vs Bottom 50%, Temporada vs Últimos 5 PJ).
 */

import { aggregateTeamMetrics, type AggregatedTeamMetrics, type TeamGamePairInput } from "./formulas";
import { SANCIONES_LUB_26_27, sortFechaValue } from "./integrity";

export interface TeamSplitGameInput extends TeamGamePairInput {
  gameId: string;
  fecha: string;
  opponent: string;
  isHome: boolean;
  won: boolean;
}

export interface SplitMetricGroup {
  label: string;
  games: number;
  wins: number;
  losses: number;
  lowSample: boolean;
  metrics: AggregatedTeamMetrics;
}

export interface TeamSplitsReport {
  season: SplitMetricGroup;
  last5: SplitMetricGroup;
  wins: SplitMetricGroup;
  losses: SplitMetricGroup;
  home: SplitMetricGroup;
  away: SplitMetricGroup;
  vsTop: SplitMetricGroup;
  vsBottom: SplitMetricGroup;
  biggestWinLossFactor: {
    label: string;
    winValue: number;
    lossValue: number;
    diff: number;
  };
  deltasL5: {
    ortg: number;
    drtg: number;
    netRtg: number;
    pace: number;
    efgPct: number;
    tovPct: number;
    orbPct: number;
    ftr: number;
  };
  trendAlert: boolean;
  trendAlertReason: string | null;
  sanctionsApplied: string[];
}

function makeGroup(label: string, items: TeamSplitGameInput[]): SplitMetricGroup {
  const wins = items.filter((g) => g.won).length;
  return {
    label,
    games: items.length,
    wins,
    losses: items.length - wins,
    lowSample: items.length < 3,
    metrics: aggregateTeamMetrics(items),
  };
}

/**
 * Calcula splits contextuales completos para un equipo.
 * `topTeams` debe provenir de la mitad superior de la tabla deportiva LUB.
 */
export function computeTeamSplits(
  games: TeamSplitGameInput[],
  topTeams: Set<string>
): TeamSplitsReport {
  const sorted = [...games].sort((a, b) => sortFechaValue(a.fecha) - sortFechaValue(b.fecha));
  const last5Games = sorted.slice(-5);

  const season = makeGroup("Temporada", sorted);
  const last5 = makeGroup("Últimos 5 PJ", last5Games);
  const wins = makeGroup("Victorias", sorted.filter((g) => g.won));
  const losses = makeGroup("Derrotas", sorted.filter((g) => !g.won));
  const home = makeGroup("Local", sorted.filter((g) => g.isHome));
  const away = makeGroup("Visitante", sorted.filter((g) => !g.isHome));
  const vsTop = makeGroup("vs Top 50%", sorted.filter((g) => topTeams.has(g.opponent)));
  const vsBottom = makeGroup("vs Bottom 50%", sorted.filter((g) => !topTeams.has(g.opponent)));

  const ffCandidates = [
    { label: "eFG%", winValue: wins.metrics.efgPct, lossValue: losses.metrics.efgPct },
    { label: "TOV%", winValue: wins.metrics.tovPct, lossValue: losses.metrics.tovPct },
    { label: "ORB%", winValue: wins.metrics.orbPct, lossValue: losses.metrics.orbPct },
    { label: "FTr", winValue: wins.metrics.ftr, lossValue: losses.metrics.ftr },
  ];
  let biggest = { ...ffCandidates[0], diff: Math.abs(ffCandidates[0].winValue - ffCandidates[0].lossValue) };
  for (const c of ffCandidates.slice(1)) {
    const diff = Math.abs(c.winValue - c.lossValue);
    if (diff > biggest.diff) {
      biggest = { ...c, diff };
    }
  }

  const deltasL5 = {
    ortg: last5.metrics.ortg - season.metrics.ortg,
    drtg: last5.metrics.drtg - season.metrics.drtg,
    netRtg: last5.metrics.netRtg - season.metrics.netRtg,
    pace: last5.metrics.pace - season.metrics.pace,
    efgPct: last5.metrics.efgPct - season.metrics.efgPct,
    tovPct: last5.metrics.tovPct - season.metrics.tovPct,
    orbPct: last5.metrics.orbPct - season.metrics.orbPct,
    ftr: last5.metrics.ftr - season.metrics.ftr,
  };

  let trendAlert = false;
  let trendAlertReason: string | null = null;
  if (last5.games >= 3) {
    if (Math.abs(deltasL5.netRtg) >= 4.0) {
      trendAlert = true;
      trendAlertReason = `NetRtg L5 ${deltasL5.netRtg > 0 ? "+" : ""}${deltasL5.netRtg.toFixed(1)} vs temporada`;
    } else if (Math.abs(deltasL5.pace) >= 3.0) {
      trendAlert = true;
      trendAlertReason = `Ritmo L5 ${deltasL5.pace > 0 ? "+" : ""}${deltasL5.pace.toFixed(1)} pos/PJ vs temporada`;
    }
  }

  const sanctionsApplied = Object.entries(SANCIONES_LUB_26_27).map(
    ([team, pts]) => `${team}: ${pts} pts`
  );

  return {
    season,
    last5,
    wins,
    losses,
    home,
    away,
    vsTop,
    vsBottom,
    biggestWinLossFactor: biggest,
    deltasL5,
    trendAlert,
    trendAlertReason,
    sanctionsApplied,
  };
}

export function isRotationChangeAlert(
  minL5: number,
  minSeason: number,
  gamesPlayed: number
): string | null {
  if (gamesPlayed <= 5 && minL5 >= 15) return "Recambio / incorporación";
  const diff = minL5 - minSeason;
  if (diff >= 5.0) return `+${diff.toFixed(1)} min L5`;
  if (diff <= -5.0) return `${diff.toFixed(1)} min L5`;
  return null;
}
