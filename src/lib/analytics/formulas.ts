/**
 * Fórmulas FIBA / Dean Oliver, agregación ponderada real y percentiles daltonismo-seguros.
 */

export interface BoxLineTotals {
  pts: number;
  fgm: number;
  fga: number;
  p2m: number;
  p2a: number;
  p3m: number;
  p3a: number;
  ftm: number;
  fta: number;
  orb: number;
  drb: number;
  tov: number;
  ast: number;
  stl: number;
  blk: number;
  pf: number;
  pfr: number;
}

export function calcTeamPossOliver(
  team: Pick<BoxLineTotals, "fgm" | "fga" | "fta" | "orb" | "tov">,
  oppDrb: number
): number {
  const rebDenom = team.orb + oppDrb;
  const orbShare = rebDenom > 0 ? team.orb / rebDenom : 0;
  return team.fga + 0.44 * team.fta - 1.07 * orbShare * (team.fga - team.fgm) + team.tov;
}

export function calcGamePossessionsEst(
  home: Pick<BoxLineTotals, "fgm" | "fga" | "fta" | "orb" | "drb" | "tov">,
  away: Pick<BoxLineTotals, "fgm" | "fga" | "fta" | "orb" | "drb" | "tov">
): number {
  const pHome = calcTeamPossOliver(home, away.drb);
  const pAway = calcTeamPossOliver(away, home.drb);
  return 0.5 * (pHome + pAway);
}

export function calcEfgPct(fgm: number, p3m: number, fga: number): number {
  return fga > 0 ? ((fgm + 0.5 * p3m) / fga) * 100 : 0;
}

export function calcTsPct(pts: number, fga: number, fta: number): number {
  const denom = 2 * (fga + 0.44 * fta);
  return denom > 0 ? (pts / denom) * 100 : 0;
}

export function calcTovPct(tov: number, fga: number, fta: number): number {
  const denom = fga + 0.44 * fta + tov;
  return denom > 0 ? (tov / denom) * 100 : 0;
}

export function calcOrbPct(orb: number, oppDrb: number): number {
  const denom = orb + oppDrb;
  return denom > 0 ? (orb / denom) * 100 : 0;
}

export function calcDrbPct(drb: number, oppOrb: number): number {
  const denom = drb + oppOrb;
  return denom > 0 ? (drb / denom) * 100 : 0;
}

export function calcFtr(fta: number, fga: number): number {
  return fga > 0 ? (fta / fga) * 100 : 0;
}

export function calc3PAr(p3a: number, fga: number): number {
  return fga > 0 ? (p3a / fga) * 100 : 0;
}

export function calcAstPct(ast: number, fgm: number): number {
  return fgm > 0 ? (ast / fgm) * 100 : 0;
}

export function calcOrtg(pts: number, poss: number): number {
  return poss > 0 ? (pts / poss) * 100 : 0;
}

export function calcDrtg(oppPts: number, poss: number): number {
  return poss > 0 ? (oppPts / poss) * 100 : 0;
}

export function calcEff(line: {
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  fga: number;
  fgm: number;
  fta: number;
  ftm: number;
  tov: number;
}): number {
  return (
    line.pts +
    line.reb +
    line.ast +
    line.stl +
    line.blk -
    (line.fga - line.fgm) -
    (line.fta - line.ftm) -
    line.tov
  );
}

export interface AggregatedTeamMetrics {
  games: number;
  pts: number;
  oppPts: number;
  poss: number;
  pace: number;
  efgPct: number;
  tsPct: number;
  fgPct: number;
  p2Pct: number;
  p3Pct: number;
  ftPct: number;
  tovPct: number;
  orbPct: number;
  drbPct: number;
  ftr: number;
  p3ar: number;
  astPct: number;
  ortg: number;
  drtg: number;
  netRtg: number;
  ppt: number;
  pp2p: number;
  pp3p: number;
  ppft: number;
  oppEfgPct: number;
  oppTovPct: number;
  oppFtr: number;
  p3a: number;
  fga: number;
}

export interface TeamGamePairInput {
  team: BoxLineTotals;
  opp: BoxLineTotals;
  possEst: number;
}

/**
 * Agregación ponderada real: suma numeradores y denominadores y divide una sola vez.
 */
export function aggregateTeamMetrics(pairs: TeamGamePairInput[]): AggregatedTeamMetrics {
  let pts = 0;
  let oppPts = 0;
  let poss = 0;
  let fgm = 0;
  let fga = 0;
  let p2m = 0;
  let p2a = 0;
  let p3m = 0;
  let p3a = 0;
  let ftm = 0;
  let fta = 0;
  let orb = 0;
  let drb = 0;
  let tov = 0;
  let ast = 0;

  let oppFgm = 0;
  let oppFga = 0;
  let oppP3m = 0;
  let oppFta = 0;
  let oppOrb = 0;
  let oppDrb = 0;
  let oppTov = 0;

  for (const p of pairs) {
    pts += p.team.pts;
    oppPts += p.opp.pts;
    poss += p.possEst;
    fgm += p.team.fgm;
    fga += p.team.fga;
    p2m += p.team.p2m;
    p2a += p.team.p2a;
    p3m += p.team.p3m;
    p3a += p.team.p3a;
    ftm += p.team.ftm;
    fta += p.team.fta;
    orb += p.team.orb;
    drb += p.team.drb;
    tov += p.team.tov;
    ast += p.team.ast;

    oppFgm += p.opp.fgm;
    oppFga += p.opp.fga;
    oppP3m += p.opp.p3m;
    oppFta += p.opp.fta;
    oppOrb += p.opp.orb;
    oppDrb += p.opp.drb;
    oppTov += p.opp.tov;
  }

  const games = pairs.length;
  const ortg = calcOrtg(pts, poss);
  const drtg = calcDrtg(oppPts, poss);

  return {
    games,
    pts,
    oppPts,
    poss,
    pace: games > 0 ? poss / games : 0,
    efgPct: calcEfgPct(fgm, p3m, fga),
    tsPct: calcTsPct(pts, fga, fta),
    fgPct: fga > 0 ? (fgm / fga) * 100 : 0,
    p2Pct: p2a > 0 ? (p2m / p2a) * 100 : 0,
    p3Pct: p3a > 0 ? (p3m / p3a) * 100 : 0,
    ftPct: fta > 0 ? (ftm / fta) * 100 : 0,
    tovPct: calcTovPct(tov, fga, fta),
    orbPct: calcOrbPct(orb, oppDrb),
    drbPct: calcDrbPct(drb, oppOrb),
    ftr: calcFtr(fta, fga),
    p3ar: calc3PAr(p3a, fga),
    astPct: calcAstPct(ast, fgm),
    ortg,
    drtg,
    netRtg: ortg - drtg,
    ppt: fga > 0 ? pts / fga : 0,
    pp2p: p2a > 0 ? (p2m * 2) / p2a : 0,
    pp3p: p3a > 0 ? (p3m * 3) / p3a : 0,
    ppft: fta > 0 ? ftm / fta : 0,
    oppEfgPct: calcEfgPct(oppFgm, oppP3m, oppFga),
    oppTovPct: calcTovPct(oppTov, oppFga, oppFta),
    oppFtr: calcFtr(oppFta, oppFga),
    p3a,
    fga,
  };
}

export type PercentileTier = "elite" | "good" | "mid" | "low" | "poor";

export interface PercentileResult {
  percentile: number; // 0..99 (always higher = better after polarity inversion)
  rank: number;       // 1..N (1 = best)
  total: number;
  tier: PercentileTier;
}

export function getPercentileTier(percentile: number): PercentileTier {
  if (percentile >= 80) return "elite";
  if (percentile >= 60) return "good";
  if (percentile >= 40) return "mid";
  if (percentile >= 20) return "low";
  return "poor";
}

/**
 * Calcula percentil (0–99) y rank (1..N) con polaridad consistente:
 * higherIsBetter = false invierte automáticamente (DRtg, TOV%, OPP_eFG%, OPP_ORB%, OPP_FTr, OPP_FG%, FP/40).
 */
export function computePercentile(
  value: number,
  population: number[],
  higherIsBetter = true
): PercentileResult {
  const valid = population.filter((x) => Number.isFinite(x));
  const n = valid.length;
  if (n <= 1) {
    return { percentile: 50, rank: 1, total: n || 1, tier: "mid" };
  }
  const sorted = [...valid].sort((a, b) => (higherIsBetter ? b - a : a - b));
  const strictlyBetter = valid.filter((x) => (higherIsBetter ? x > value : x < value)).length;
  const rank = strictlyBetter + 1;

  // Percentil 0..99: el mejor obtiene 99, el peor 0
  const rawPct = ((n - rank) / (n - 1)) * 99;
  const percentile = Math.max(0, Math.min(99, Math.round(rawPct)));

  // Fallback check if sorted isn't used
  void sorted;

  return {
    percentile,
    rank,
    total: n,
    tier: getPercentileTier(percentile),
  };
}
