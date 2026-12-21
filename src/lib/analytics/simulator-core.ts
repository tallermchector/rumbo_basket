export type SimulationMode = "future" | "backtest";
export type FormWindow = "sea" | "l5";

export interface ScheduleGame {
  id: number;
  fecha: string;
  fase: string;
  local: string;
  visitante: string;
  resultadoOHora: string;
  estado: "Finalizado" | "Programado" | string;
  sede: string;
  urlPartido: string;
  hasBoxscore: boolean;
  ptsLocal?: number;
  ptsVisitante?: number;
}

export interface TeamBaseStats {
  equipo: string;
  pj: number;
  pace: number;
  paceStd: number;
  ortg: number;
  drtg: number;
  efg: number;
  efgStd: number;
  p3Pct: number;
  p3Std: number;
  tlPct: number;
  tlStd: number;
  tov: number;
  tovStd: number;
  orb: number;
  orbStd: number;
  drb: number;
  ftr: number;
  ptsPintura: number;
  ptsContraataque: number;
  ptsTrasPerdida: number;
  p2Ar: number;
  p3Ar: number;
}

export interface PlayerBaseStats {
  jugador: string;
  equipo: string;
  camiseta: number;
  posicion: string;
  pj: number;
  minAvg: number;
  ptsAvg: number;
  ptsStd: number;
  rebAvg: number;
  rebStd: number;
  astAvg: number;
  astStd: number;
  p3mAvg: number;
  p3mStd: number;
  tovAvg: number;
  tovStd: number;
  effAvg: number;
  effStd: number;
}

export interface LeagueBaseline {
  ortg: number;
  drtg: number;
  pace: number;
  efg: number;
  tov: number;
  orb: number;
}

export interface ActualTeamStats {
  equipo: string;
  pts: number;
  q1?: number;
  q2?: number;
  q3?: number;
  q4?: number;
  ot?: number;
  efg?: number;
  p3Pct?: number;
  tlPct?: number;
  tov?: number;
  orb?: number;
  drb?: number;
  ftr?: number;
  ptsPintura?: number;
  ptsContraataque?: number;
  ptsTrasPerdida?: number;
}

export interface ActualPlayerStats {
  jugador: string;
  equipo: string;
  pts: number;
  reb: number;
  ast: number;
  p3m: number;
  tov: number;
  eff: number;
}

export interface ActualGameData {
  ptsLocal: number;
  ptsVisitante: number;
  enOt: boolean;
  local: ActualTeamStats;
  visitante: ActualTeamStats;
  players: ActualPlayerStats[];
}

export interface SimulationSnapshot {
  partidoId: number;
  fecha: string;
  fase: string;
  sede: string;
  local: string;
  visitante: string;
  mode: SimulationMode;
  targetFechaKey: number;
  preGamesCount: number;
  preGameIds: number[];
  league: LeagueBaseline;
  homeSeason: TeamBaseStats;
  homeL5: TeamBaseStats;
  awaySeason: TeamBaseStats;
  awayL5: TeamBaseStats;
  homePlayers: PlayerBaseStats[];
  awayPlayers: PlayerBaseStats[];
  actual: ActualGameData | null;
}

export interface SimulationOptions {
  sims?: number;
  seed?: number;
  pace?: number;
  homeAdv?: number;
  form?: FormWindow;
  locAdj?: number;
  visAdj?: number;
}

export interface MetricSummary {
  mean: number;
  median: number;
  p10: number;
  p25: number;
  p75: number;
  p90: number;
  min: number;
  max: number;
}

export interface HistogramBin {
  label: string;
  from: number;
  to: number;
  count: number;
  pct: number;
}

export interface SimulatedGameRun {
  sim: number;
  homePts: number;
  awayPts: number;
  margin: number;
  total: number;
  pace: number;
  ot: boolean;
  otPeriods: number;
  qHome: [number, number, number, number];
  qAway: [number, number, number, number];
  otHome: number;
  otAway: number;
  winner: "local" | "visitante";
  homeEfg: number;
  awayEfg: number;
  homeTov: number;
  awayTov: number;
  homeOrb: number;
  awayOrb: number;
  homePintura: number;
  awayPintura: number;
}

export interface PlayerSimulationSummary {
  jugador: string;
  equipo: string;
  side: "local" | "visitante";
  camiseta: number;
  posicion: string;
  pj: number;
  minAvg: number;
  pts: MetricSummary;
  reb: MetricSummary;
  ast: MetricSummary;
  p3m: MetricSummary;
  tov: MetricSummary;
  eff: MetricSummary;
  ptsHistogram: HistogramBin[];
  actual?: ActualPlayerStats | null;
}

export interface BacktestEvaluation {
  predictedWinner: "local" | "visitante";
  actualWinner: "local" | "visitante" | "empate";
  correctWinner: boolean;
  projectedTotal: number;
  actualTotal: number;
  totalError: number;
  projectedMargin: number;
  actualMargin: number;
  marginError: number;
  homeInP10P90: boolean;
  awayInP10P90: boolean;
  totalInP10P90: boolean;
  marginInP10P90: boolean;
  playerPtsMae: number | null;
  playerCountCompared: number;
  teamMae: number;
}

export interface SimulationSummary {
  sims: number;
  seed: number;
  paceUsed: number;
  homeAdvUsed: number;
  formUsed: FormWindow;
  locAdjUsed: number;
  visAdjUsed: number;
  homeWinPct: number;
  awayWinPct: number;
  closeGamesPct: number;
  blowoutsPct: number;
  otPct: number;
  homePts: MetricSummary;
  awayPts: MetricSummary;
  margin: MetricSummary;
  total: MetricSummary;
  avgQuartersHome: [number, number, number, number];
  avgQuartersAway: [number, number, number, number];
  avgHomeTeam: {
    efg: number;
    tov: number;
    orb: number;
    pintura: number;
  };
  avgAwayTeam: {
    efg: number;
    tov: number;
    orb: number;
    pintura: number;
  };
  marginHistogram: HistogramBin[];
}

export interface SimulationResult {
  partidoId: number;
  fecha: string;
  fase: string;
  sede: string;
  local: string;
  visitante: string;
  mode: SimulationMode;
  preGamesCount: number;
  options: Required<SimulationOptions>;
  summary: SimulationSummary;
  runs: SimulatedGameRun[];
  players: PlayerSimulationSummary[];
  homeBase: TeamBaseStats;
  awayBase: TeamBaseStats;
  league: LeagueBaseline;
  actual: ActualGameData | null;
  evaluation: BacktestEvaluation | null;
}

/** PRNG determinista Mulberry32 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNormal(rng: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const val = spare;
      spare = null;
      return val;
    }
    let u = 0;
    let v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    const mag = Math.sqrt(-2.0 * Math.log(u));
    spare = mag * Math.sin(2.0 * Math.PI * v);
    return mag * Math.cos(2.0 * Math.PI * v);
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function summarizeValues(values: number[]): MetricSummary {
  if (values.length === 0) {
    return { mean: 0, median: 0, p10: 0, p25: 0, p75: 0, p90: 0, min: 0, max: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  return {
    mean: round1(mean),
    median: round1(percentile(sorted, 0.5)),
    p10: round1(percentile(sorted, 0.1)),
    p25: round1(percentile(sorted, 0.25)),
    p75: round1(percentile(sorted, 0.75)),
    p90: round1(percentile(sorted, 0.9)),
    min: round1(sorted[0]),
    max: round1(sorted[sorted.length - 1]),
  };
}

function buildHistogram(values: number[], binSize: number, fixedMin?: number, fixedMax?: number): HistogramBin[] {
  if (values.length === 0) return [];
  const rawMin = fixedMin ?? Math.floor(Math.min(...values) / binSize) * binSize;
  const rawMax = fixedMax ?? Math.ceil(Math.max(...values) / binSize) * binSize;
  const start = rawMin;
  const end = Math.max(start + binSize, rawMax);
  const bins: HistogramBin[] = [];
  for (let x = start; x < end; x += binSize) {
    bins.push({
      label: `${x >= 0 && fixedMin !== undefined && fixedMin < 0 ? "+" : ""}${x}`,
      from: x,
      to: x + binSize,
      count: 0,
      pct: 0,
    });
  }
  for (const v of values) {
    const idx = clamp(Math.floor((v - start) / binSize), 0, bins.length - 1);
    bins[idx].count += 1;
  }
  for (const b of bins) {
    b.pct = round1((b.count / values.length) * 100);
  }
  return bins;
}

function splitIntoQuarters(total: number, randNormal: () => number): [number, number, number, number] {
  const weights = [
    clamp(0.25 + randNormal() * 0.032, 0.14, 0.36),
    clamp(0.25 + randNormal() * 0.032, 0.14, 0.36),
    clamp(0.25 + randNormal() * 0.034, 0.14, 0.36),
    clamp(0.25 + randNormal() * 0.036, 0.14, 0.36),
  ];
  const sumW = weights.reduce((s, w) => s + w, 0);
  const raw = weights.map((w) => Math.max(0, Math.round((total * w) / sumW)));
  const diff = total - (raw[0] + raw[1] + raw[2] + raw[3]);
  raw[3] = Math.max(0, raw[3] + diff);
  return [raw[0], raw[1], raw[2], raw[3]];
}

function simulatePlayerArray(
  players: PlayerBaseStats[],
  side: "local" | "visitante",
  sims: number,
  teamScaleSeries: number[],
  randNormal: () => number,
  actualByKey: Map<string, ActualPlayerStats>
): PlayerSimulationSummary[] {
  return players.map((p) => {
    const ptsArr = new Array<number>(sims);
    const rebArr = new Array<number>(sims);
    const astArr = new Array<number>(sims);
    const p3mArr = new Array<number>(sims);
    const tovArr = new Array<number>(sims);
    const effArr = new Array<number>(sims);

    const ptsStd = Math.max(1.8, p.ptsStd || p.ptsAvg * 0.35);
    const rebStd = Math.max(0.9, p.rebStd || p.rebAvg * 0.45);
    const astStd = Math.max(0.7, p.astStd || p.astAvg * 0.5);
    const p3Std = Math.max(0.5, p.p3mStd || Math.max(0.6, p.p3mAvg * 0.65));
    const tovStd = Math.max(0.5, p.tovStd || Math.max(0.6, p.tovAvg * 0.55));
    const effStd = Math.max(2.5, p.effStd || Math.abs(p.effAvg) * 0.45 + 3);

    for (let i = 0; i < sims; i++) {
      // Escala suave por ritmo/eficiencia colectiva
      const scale = clamp(1 + (teamScaleSeries[i] - 1) * 0.55, 0.78, 1.24);
      const zPts = randNormal();
      const pts = Math.max(0, Math.round(p.ptsAvg * scale + zPts * ptsStd));
      const reb = Math.max(0, Math.round(p.rebAvg * (0.94 + 0.06 * scale) + randNormal() * rebStd));
      const ast = Math.max(0, Math.round(p.astAvg * scale + randNormal() * astStd));
      const p3m = Math.max(0, Math.round(p.p3mAvg * scale + (zPts * 0.35 + randNormal() * 0.93) * p3Std));
      const tov = Math.max(0, Math.round(p.tovAvg + randNormal() * tovStd));
      // EFF correlacionado con puntos/rebotes/asistencias/pérdidas
      const effNoise = (zPts * 0.65 + randNormal() * 0.76) * effStd * 0.7;
      const eff = Math.round(
        p.effAvg * scale + (pts - p.ptsAvg * scale) * 0.85 + (reb - p.rebAvg) * 0.8 + (ast - p.astAvg) * 0.7 - (tov - p.tovAvg) * 0.9 + effNoise * 0.3
      );

      ptsArr[i] = pts;
      rebArr[i] = reb;
      astArr[i] = ast;
      p3mArr[i] = p3m;
      tovArr[i] = tov;
      effArr[i] = eff;
    }

    const key = `${p.equipo.toUpperCase()}::${p.jugador.toUpperCase()}`;
    return {
      jugador: p.jugador,
      equipo: p.equipo,
      side,
      camiseta: p.camiseta,
      posicion: p.posicion,
      pj: p.pj,
      minAvg: round1(p.minAvg),
      pts: summarizeValues(ptsArr),
      reb: summarizeValues(rebArr),
      ast: summarizeValues(astArr),
      p3m: summarizeValues(p3mArr),
      tov: summarizeValues(tovArr),
      eff: summarizeValues(effArr),
      ptsHistogram: buildHistogram(ptsArr, 4, 0, Math.max(20, Math.ceil((Math.max(...ptsArr, 12) + 2) / 4) * 4)),
      actual: actualByKey.get(key) ?? null,
    };
  });
}

export function evaluateAgainstActual(
  summary: SimulationSummary,
  players: PlayerSimulationSummary[],
  actual: ActualGameData
): BacktestEvaluation {
  const predictedWinner: "local" | "visitante" = summary.homeWinPct >= 50 ? "local" : "visitante";
  const actualWinner: "local" | "visitante" | "empate" =
    actual.ptsLocal > actual.ptsVisitante
      ? "local"
      : actual.ptsVisitante > actual.ptsLocal
        ? "visitante"
        : "empate";

  const projectedTotal = summary.total.mean;
  const actualTotal = actual.ptsLocal + actual.ptsVisitante;
  const projectedMargin = summary.margin.mean;
  const actualMargin = actual.ptsLocal - actual.ptsVisitante;

  const actualByKey = new Map<string, ActualPlayerStats>();
  for (const ap of actual.players) {
    actualByKey.set(`${ap.equipo.toUpperCase()}::${ap.jugador.toUpperCase()}`, ap);
  }

  let playerAbsErrSum = 0;
  let playerCountCompared = 0;
  for (const sp of players) {
    const ap = sp.actual ?? actualByKey.get(`${sp.equipo.toUpperCase()}::${sp.jugador.toUpperCase()}`);
    if (ap) {
      playerAbsErrSum += Math.abs(sp.pts.mean - ap.pts);
      playerCountCompared += 1;
    }
  }

  const teamMae = round1(
    (Math.abs(summary.homePts.mean - actual.ptsLocal) + Math.abs(summary.awayPts.mean - actual.ptsVisitante)) / 2
  );

  return {
    predictedWinner,
    actualWinner,
    correctWinner: predictedWinner === actualWinner,
    projectedTotal: round1(projectedTotal),
    actualTotal,
    totalError: round1(actualTotal - projectedTotal),
    projectedMargin: round1(projectedMargin),
    actualMargin,
    marginError: round1(actualMargin - projectedMargin),
    homeInP10P90: actual.ptsLocal >= summary.homePts.p10 && actual.ptsLocal <= summary.homePts.p90,
    awayInP10P90: actual.ptsVisitante >= summary.awayPts.p10 && actual.ptsVisitante <= summary.awayPts.p90,
    totalInP10P90: actualTotal >= summary.total.p10 && actualTotal <= summary.total.p90,
    marginInP10P90: actualMargin >= summary.margin.p10 && actualMargin <= summary.margin.p90,
    playerPtsMae: playerCountCompared > 0 ? round1(playerAbsErrSum / playerCountCompared) : null,
    playerCountCompared,
    teamMae,
  };
}

/**
 * Ejecuta la simulación Monte Carlo determinista usando un SimulationSnapshot pre-partido.
 * Segura para navegador y servidor (cero dependencias de Node/fs).
 */
export function runMonteCarloFromSnapshot(
  snapshot: SimulationSnapshot,
  rawOptions: SimulationOptions = {}
): SimulationResult {
  const sims = Math.max(100, Math.min(5000, Math.round(rawOptions.sims ?? 1000)));
  const seed = Number.isFinite(rawOptions.seed) ? Math.floor(rawOptions.seed as number) : snapshot.partidoId;
  const form: FormWindow = rawOptions.form === "l5" ? "l5" : "sea";
  const homeAdv = Number.isFinite(rawOptions.homeAdv) ? Number(rawOptions.homeAdv) : 2.0;
  const locAdj = Number.isFinite(rawOptions.locAdj) ? Number(rawOptions.locAdj) : 0;
  const visAdj = Number.isFinite(rawOptions.visAdj) ? Number(rawOptions.visAdj) : 0;

  const homeBase = form === "l5" && snapshot.homeL5.pj > 0 ? snapshot.homeL5 : snapshot.homeSeason;
  const awayBase = form === "l5" && snapshot.awayL5.pj > 0 ? snapshot.awayL5 : snapshot.awaySeason;

  const defaultPace = round1((homeBase.pace + awayBase.pace) / 2);
  const paceUsed =
    Number.isFinite(rawOptions.pace) && (rawOptions.pace as number) > 40
      ? Number(rawOptions.pace)
      : defaultPace;

  const rng = mulberry32(seed);
  const randNormal = createNormal(rng);

  const leagueOrtg = snapshot.league.ortg || 105;
  // ORtg esperado ajustado por DRtg rival vs media de la liga + ventaja localía + ajustes manuales
  const homeAdvOrtg = (homeAdv / Math.max(60, paceUsed)) * 100;
  const homeExpOrtg = homeBase.ortg + (awayBase.drtg - leagueOrtg) * 0.55 + homeAdvOrtg + locAdj;
  const awayExpOrtg = awayBase.ortg + (homeBase.drtg - leagueOrtg) * 0.55 - homeAdvOrtg * 0.25 + visAdj;

  const paceStd = Math.max(2.5, Math.min(6.5, (homeBase.paceStd + awayBase.paceStd) / 2));

  const runs: SimulatedGameRun[] = new Array(sims);
  const homePtsArr = new Array<number>(sims);
  const awayPtsArr = new Array<number>(sims);
  const marginArr = new Array<number>(sims);
  const totalArr = new Array<number>(sims);
  const homeScaleArr = new Array<number>(sims);
  const awayScaleArr = new Array<number>(sims);

  let homeWins = 0;
  let closeGames = 0;
  let blowouts = 0;
  let otGames = 0;
  const qHomeSum = [0, 0, 0, 0];
  const qAwaySum = [0, 0, 0, 0];
  let sumHomeEfg = 0;
  let sumAwayEfg = 0;
  let sumHomeTov = 0;
  let sumAwayTov = 0;
  let sumHomeOrb = 0;
  let sumAwayOrb = 0;
  let sumHomePaint = 0;
  let sumAwayPaint = 0;

  for (let i = 0; i < sims; i++) {
    const simPace = clamp(paceUsed + randNormal() * paceStd, 58, 96);

    // Shocks correlacionados de tiro, pérdidas, rebote ofensivo y pintura
    const hEfgZ = randNormal();
    const hTovZ = randNormal();
    const hOrbZ = randNormal();
    const hPaintZ = 0.45 * hEfgZ + 0.89 * randNormal();

    const aEfgZ = randNormal();
    const aTovZ = randNormal();
    const aOrbZ = randNormal();
    const aPaintZ = 0.45 * aEfgZ + 0.89 * randNormal();

    const homeEfg = clamp(homeBase.efg + hEfgZ * Math.max(3.8, homeBase.efgStd), 32, 74);
    const awayEfg = clamp(awayBase.efg + aEfgZ * Math.max(3.8, awayBase.efgStd), 32, 74);

    const home3p = clamp(homeBase.p3Pct + (0.65 * hEfgZ + 0.76 * randNormal()) * Math.max(5.5, homeBase.p3Std), 12, 62);
    const away3p = clamp(awayBase.p3Pct + (0.65 * aEfgZ + 0.76 * randNormal()) * Math.max(5.5, awayBase.p3Std), 12, 62);

    const homeTl = clamp(homeBase.tlPct + randNormal() * Math.max(4.5, homeBase.tlStd), 45, 96);
    const awayTl = clamp(awayBase.tlPct + randNormal() * Math.max(4.5, awayBase.tlStd), 45, 96);

    const homeTov = clamp(homeBase.tov + hTovZ * Math.max(2.6, homeBase.tovStd), 6, 30);
    const awayTov = clamp(awayBase.tov + aTovZ * Math.max(2.6, awayBase.tovStd), 6, 30);

    const homeOrb = clamp(homeBase.orb + hOrbZ * Math.max(3.5, homeBase.orbStd), 10, 50);
    const awayOrb = clamp(awayBase.orb + aOrbZ * Math.max(3.5, awayBase.orbStd), 10, 50);

    const hPaint = Math.max(12, Math.round(homeBase.ptsPintura + hPaintZ * 6.5));
    const aPaint = Math.max(12, Math.round(awayBase.ptsPintura + aPaintZ * 6.5));

    // Trasladar desviaciones de Four Factors a ORtg
    const hDeltaOrtg =
      (homeEfg - homeBase.efg) * 1.12 +
      (home3p - homeBase.p3Pct) * 0.14 +
      (homeTl - homeBase.tlPct) * 0.08 -
      (homeTov - homeBase.tov) * 1.05 +
      (homeOrb - homeBase.orb) * 0.52 +
      randNormal() * 2.8;

    const aDeltaOrtg =
      (awayEfg - awayBase.efg) * 1.12 +
      (away3p - awayBase.p3Pct) * 0.14 +
      (awayTl - awayBase.tlPct) * 0.08 -
      (awayTov - awayBase.tov) * 1.05 +
      (awayOrb - awayBase.orb) * 0.52 +
      randNormal() * 2.8;

    const hOrtg = clamp(homeExpOrtg + hDeltaOrtg, 68, 145);
    const aOrtg = clamp(awayExpOrtg + aDeltaOrtg, 68, 145);

    const hRegPts = Math.max(46, Math.round((simPace * hOrtg) / 100));
    const aRegPts = Math.max(46, Math.round((simPace * aOrtg) / 100));

    const qHome = splitIntoQuarters(hRegPts, randNormal);
    const qAway = splitIntoQuarters(aRegPts, randNormal);

    let homePts = hRegPts;
    let awayPts = aRegPts;
    let otPeriods = 0;
    let otHome = 0;
    let otAway = 0;

    while (homePts === awayPts && otPeriods < 4) {
      otPeriods += 1;
      const otPace = simPace * 0.125;
      const hOt = Math.max(3, Math.round((otPace * clamp(hOrtg + randNormal() * 9, 70, 145)) / 100));
      const aOt = Math.max(3, Math.round((otPace * clamp(aOrtg + randNormal() * 9, 70, 145)) / 100));
      otHome += hOt;
      otAway += aOt;
      homePts += hOt;
      awayPts += aOt;
    }
    if (homePts === awayPts) {
      if (rng() >= 0.5) {
        homePts += 2;
        otHome += 2;
      } else {
        awayPts += 2;
        otAway += 2;
      }
    }

    const margin = homePts - awayPts;
    const total = homePts + awayPts;
    const winner: "local" | "visitante" = margin > 0 ? "local" : "visitante";

    if (winner === "local") homeWins += 1;
    if (Math.abs(margin) <= 5) closeGames += 1;
    if (Math.abs(margin) >= 15) blowouts += 1;
    if (otPeriods > 0) otGames += 1;

    for (let q = 0; q < 4; q++) {
      qHomeSum[q] += qHome[q];
      qAwaySum[q] += qAway[q];
    }
    sumHomeEfg += homeEfg;
    sumAwayEfg += awayEfg;
    sumHomeTov += homeTov;
    sumAwayTov += awayTov;
    sumHomeOrb += homeOrb;
    sumAwayOrb += awayOrb;
    sumHomePaint += hPaint;
    sumAwayPaint += aPaint;

    homePtsArr[i] = homePts;
    awayPtsArr[i] = awayPts;
    marginArr[i] = margin;
    totalArr[i] = total;
    homeScaleArr[i] = homePts / Math.max(55, (paceUsed * homeExpOrtg) / 100);
    awayScaleArr[i] = awayPts / Math.max(55, (paceUsed * awayExpOrtg) / 100);

    runs[i] = {
      sim: i + 1,
      homePts,
      awayPts,
      margin,
      total,
      pace: round1(simPace),
      ot: otPeriods > 0,
      otPeriods,
      qHome,
      qAway,
      otHome,
      otAway,
      winner,
      homeEfg: round1(homeEfg),
      awayEfg: round1(awayEfg),
      homeTov: round1(homeTov),
      awayTov: round1(awayTov),
      homeOrb: round1(homeOrb),
      awayOrb: round1(awayOrb),
      homePintura: hPaint,
      awayPintura: aPaint,
    };
  }

  const actualByKey = new Map<string, ActualPlayerStats>();
  if (snapshot.actual) {
    for (const ap of snapshot.actual.players) {
      actualByKey.set(`${ap.equipo.toUpperCase()}::${ap.jugador.toUpperCase()}`, ap);
    }
  }

  const players = [
    ...simulatePlayerArray(snapshot.homePlayers, "local", sims, homeScaleArr, randNormal, actualByKey),
    ...simulatePlayerArray(snapshot.awayPlayers, "visitante", sims, awayScaleArr, randNormal, actualByKey),
  ];

  const homeWinPct = round1((homeWins / sims) * 100);
  const summary: SimulationSummary = {
    sims,
    seed,
    paceUsed: round1(paceUsed),
    homeAdvUsed: round1(homeAdv),
    formUsed: form,
    locAdjUsed: round1(locAdj),
    visAdjUsed: round1(visAdj),
    homeWinPct,
    awayWinPct: round1(100 - homeWinPct),
    closeGamesPct: round1((closeGames / sims) * 100),
    blowoutsPct: round1((blowouts / sims) * 100),
    otPct: round1((otGames / sims) * 100),
    homePts: summarizeValues(homePtsArr),
    awayPts: summarizeValues(awayPtsArr),
    margin: summarizeValues(marginArr),
    total: summarizeValues(totalArr),
    avgQuartersHome: [
      round1(qHomeSum[0] / sims),
      round1(qHomeSum[1] / sims),
      round1(qHomeSum[2] / sims),
      round1(qHomeSum[3] / sims),
    ],
    avgQuartersAway: [
      round1(qAwaySum[0] / sims),
      round1(qAwaySum[1] / sims),
      round1(qAwaySum[2] / sims),
      round1(qAwaySum[3] / sims),
    ],
    avgHomeTeam: {
      efg: round1(sumHomeEfg / sims),
      tov: round1(sumHomeTov / sims),
      orb: round1(sumHomeOrb / sims),
      pintura: round1(sumHomePaint / sims),
    },
    avgAwayTeam: {
      efg: round1(sumAwayEfg / sims),
      tov: round1(sumAwayTov / sims),
      orb: round1(sumAwayOrb / sims),
      pintura: round1(sumAwayPaint / sims),
    },
    marginHistogram: buildHistogram(marginArr, 5, -30, 30),
  };

  const evaluation = snapshot.actual
    ? evaluateAgainstActual(summary, players, snapshot.actual)
    : null;

  return {
    partidoId: snapshot.partidoId,
    fecha: snapshot.fecha,
    fase: snapshot.fase,
    sede: snapshot.sede,
    local: snapshot.local,
    visitante: snapshot.visitante,
    mode: snapshot.mode,
    preGamesCount: snapshot.preGamesCount,
    options: {
      sims,
      seed,
      pace: round1(paceUsed),
      homeAdv: round1(homeAdv),
      form,
      locAdj: round1(locAdj),
      visAdj: round1(visAdj),
    },
    summary,
    runs,
    players,
    homeBase,
    awayBase,
    league: snapshot.league,
    actual: snapshot.actual,
    evaluation,
  };
}

/**
 * Parsea un JSON oficial de FIBA LiveStats (`data.json`) en ActualGameData.
 */
export function parseFibaDataJson(
  rawText: string,
  homeTeamName: string,
  awayTeamName: string
): ActualGameData {
  const json = JSON.parse(rawText) as {
    tm?: Record<
      string,
      {
        name?: string;
        score?: number;
        p1_score?: number;
        p2_score?: number;
        p3_score?: number;
        p4_score?: number;
        ot_score?: number;
        tot_sFieldGoalsMade?: number;
        tot_sFieldGoalsAttempted?: number;
        tot_sThreePointersMade?: number;
        tot_sThreePointersAttempted?: number;
        tot_sFreeThrowsMade?: number;
        tot_sFreeThrowsAttempted?: number;
        tot_sTurnovers?: number;
        tot_sReboundsOffensive?: number;
        tot_sReboundsDefensive?: number;
        tot_sPointsInThePaint?: number;
        tot_sPointsFastBreak?: number;
        tot_sPointsFromTurnovers?: number;
        pl?: Record<
          string,
          {
            name?: string;
            firstName?: string;
            familyName?: string;
            sPoints?: number;
            sReboundsTotal?: number;
            sAssists?: number;
            sThreePointersMade?: number;
            sTurnovers?: number;
            eff_1?: number;
            sEfficiency?: number;
          }
        >;
      }
    >;
    ot?: number;
  };

  if (!json.tm || (!json.tm["1"] && !json.tm["2"])) {
    throw new Error("El JSON no contiene la estructura tm['1']/tm['2'] de FIBA LiveStats.");
  }

  const tm1 = json.tm["1"];
  const tm2 = json.tm["2"];
  const norm = (s?: string) => (s ?? "").toUpperCase().trim();
  const swap =
    tm1?.name &&
    norm(tm2?.name).includes(norm(homeTeamName).slice(0, 4)) &&
    !norm(tm1?.name).includes(norm(homeTeamName).slice(0, 4));
  const loc = swap ? tm2 : tm1;
  const vis = swap ? tm1 : tm2;

  const toTeamStats = (t: typeof tm1, fallbackName: string): ActualTeamStats => {
    const fga = Number(t?.tot_sFieldGoalsAttempted ?? 0);
    const fgm = Number(t?.tot_sFieldGoalsMade ?? 0);
    const p3m = Number(t?.tot_sThreePointersMade ?? 0);
    const p3a = Number(t?.tot_sThreePointersAttempted ?? 0);
    const ftm = Number(t?.tot_sFreeThrowsMade ?? 0);
    const fta = Number(t?.tot_sFreeThrowsAttempted ?? 0);
    const tov = Number(t?.tot_sTurnovers ?? 0);
    const pts = Number(t?.score ?? 0);
    const efg = fga > 0 ? round1(((fgm + 0.5 * p3m) / fga) * 100) : undefined;
    const tovPct = fga + 0.44 * fta + tov > 0 ? round1((tov / (fga + 0.44 * fta + tov)) * 100) : undefined;
    return {
      equipo: fallbackName,
      pts,
      q1: t?.p1_score !== undefined ? Number(t.p1_score) : undefined,
      q2: t?.p2_score !== undefined ? Number(t.p2_score) : undefined,
      q3: t?.p3_score !== undefined ? Number(t.p3_score) : undefined,
      q4: t?.p4_score !== undefined ? Number(t.p4_score) : undefined,
      ot: t?.ot_score !== undefined ? Number(t.ot_score) : undefined,
      efg,
      p3Pct: p3a > 0 ? round1((p3m / p3a) * 100) : undefined,
      tlPct: fta > 0 ? round1((ftm / fta) * 100) : undefined,
      tov: tovPct,
      ftr: fga > 0 ? round1((fta / fga) * 100) : undefined,
      ptsPintura: t?.tot_sPointsInThePaint !== undefined ? Number(t.tot_sPointsInThePaint) : undefined,
      ptsContraataque: t?.tot_sPointsFastBreak !== undefined ? Number(t.tot_sPointsFastBreak) : undefined,
      ptsTrasPerdida: t?.tot_sPointsFromTurnovers !== undefined ? Number(t.tot_sPointsFromTurnovers) : undefined,
    };
  };

  const extractPlayers = (t: typeof tm1, teamName: string): ActualPlayerStats[] => {
    const out: ActualPlayerStats[] = [];
    if (!t?.pl) return out;
    for (const pl of Object.values(t.pl)) {
      const name =
        pl.name?.trim() ||
        [pl.firstName, pl.familyName].filter(Boolean).join(" ").trim();
      if (!name) continue;
      out.push({
        jugador: name,
        equipo: teamName,
        pts: Number(pl.sPoints ?? 0),
        reb: Number(pl.sReboundsTotal ?? 0),
        ast: Number(pl.sAssists ?? 0),
        p3m: Number(pl.sThreePointersMade ?? 0),
        tov: Number(pl.sTurnovers ?? 0),
        eff: Number(pl.eff_1 ?? pl.sEfficiency ?? 0),
      });
    }
    return out;
  };

  const localStats = toTeamStats(loc, homeTeamName);
  const awayStats = toTeamStats(vis, awayTeamName);

  return {
    ptsLocal: localStats.pts,
    ptsVisitante: awayStats.pts,
    enOt: Number(json.ot ?? 0) > 0 || Number(loc?.ot_score ?? 0) > 0 || Number(vis?.ot_score ?? 0) > 0,
    local: localStats,
    visitante: awayStats,
    players: [...extractPlayers(loc, homeTeamName), ...extractPlayers(vis, awayTeamName)],
  };
}
