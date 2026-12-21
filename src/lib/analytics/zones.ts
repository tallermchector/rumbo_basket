/**
 * Geometría FIBA (14m media cancha x 15m ancho, aro en 1.575m, 7.5m),
 * clasificación de 5 zonas, defensa concedida, matchup y xFG%/xPPS/Shot Making.
 * Paridad exacta con docs/referencia/scripts/03_zonificacion_tiros.py y lub_utils.py.
 */

export const FIBA_ZONES = [
  "Aro / Zona Restringida",
  "Pintura No Restringida",
  "Media Distancia",
  "Triple Esquina",
  "Triple Frontal / 45°",
] as const;

export type FibaZone = (typeof FIBA_ZONES)[number];

export interface ZoneClassification {
  zone: FibaZone;
  distM: number;
  xm: number;
  ym: number;
  points: number;
}

/**
 * Plega x > 50 a media cancha izquierda (14m x 15m) con aro en (1.575, 7.5).
 * Orden estricto:
 *   1. Triple (shotType === '3pt' || dist >= 6.65) -> Esquina si xm <= 3.1 && (ym <= 1.5 || ym >= 13.5)
 *   2. Aro / Zona Restringida (dist <= 1.45)
 *   3. Pintura No Restringida (xm <= 5.8 && ym >= 5.05 && ym <= 9.95)
 *   4. Media Distancia
 */
export function classifyShotZone(
  x: number,
  y: number,
  shotType: string
): ZoneClassification {
  let xf = x;
  let yf = y;
  if (xf > 50) {
    xf = 100 - xf;
    yf = 100 - yf;
  }
  const xm = (xf / 50) * 14;
  const ym = (yf / 100) * 15;
  const distRaw = Math.hypot(xm - 1.575, ym - 7.5);
  const distM = Math.round(distRaw * 10) / 10;

  const isThree = shotType.trim().toLowerCase() === "3pt" || distRaw >= 6.65;
  let zone: FibaZone;
  if (isThree) {
    if (xm <= 3.1 && (ym <= 1.5 || ym >= 13.5)) {
      zone = "Triple Esquina";
    } else {
      zone = "Triple Frontal / 45°";
    }
  } else if (distRaw <= 1.45) {
    zone = "Aro / Zona Restringida";
  } else if (xm <= 5.8 && ym >= 5.05 && ym <= 9.95) {
    zone = "Pintura No Restringida";
  } else {
    zone = "Media Distancia";
  }

  return {
    zone,
    distM,
    xm,
    ym,
    points: isThree ? 3 : 2,
  };
}

export interface ZoneBenchmark {
  zone: FibaZone;
  attempts: number;
  made: number;
  points: number;
  freqPct: number;
  fgPct: number;
  pps: number;
}

export interface ZoneAggInput {
  zone: string;
  attempts: number;
  made: number;
  points: number;
}

export interface ShotQualitySummary {
  totalAttempts: number;
  totalMade: number;
  totalPoints: number;
  fgPct: number;
  xFgPct: number;
  shotMakingFg: number;
  pps: number;
  xPps: number;
  shotMakingPps: number;
  efgPct: number;
  xEfgPct: number;
  deltaEfgPct: number;
  pointsOverExpected: number;
  quadrant:
    | "elite"
    | "positive_regression"
    | "negative_regression"
    | "poor";
  quadrantLabel: string;
}

export function computeShotQuality(
  zones: ZoneAggInput[],
  benchmarks: ZoneBenchmark[]
): ShotQualitySummary {
  const bMap = new Map<string, ZoneBenchmark>();
  for (const b of benchmarks) bMap.set(b.zone, b);

  let totalAttempts = 0;
  let totalMade = 0;
  let totalPoints = 0;
  let expectedMadeSum = 0;
  let expectedPtsSum = 0;

  for (const z of zones) {
    if (z.attempts <= 0) continue;
    const b = bMap.get(z.zone);
    totalAttempts += z.attempts;
    totalMade += z.made;
    totalPoints += z.points;
    if (b) {
      expectedMadeSum += z.attempts * (b.fgPct / 100);
      expectedPtsSum += z.attempts * b.pps;
    }
  }

  const fgPct = totalAttempts > 0 ? (totalMade / totalAttempts) * 100 : 0;
  const xFgPct = totalAttempts > 0 ? (expectedMadeSum / totalAttempts) * 100 : 0;
  const pps = totalAttempts > 0 ? totalPoints / totalAttempts : 0;
  const xPps = totalAttempts > 0 ? expectedPtsSum / totalAttempts : 0;
  const efgPct = (pps / 2) * 100;
  const xEfgPct = (xPps / 2) * 100;
  const shotMakingFg = fgPct - xFgPct;
  const shotMakingPps = pps - xPps;
  const pointsOverExpected = totalPoints - expectedPtsSum;

  const avgLeaguePps =
    benchmarks.reduce((acc, b) => acc + b.points, 0) /
    Math.max(1, benchmarks.reduce((acc, b) => acc + b.attempts, 0));

  const highQuality = xPps >= avgLeaguePps;
  const highMaking = shotMakingPps >= 0;

  let quadrant: ShotQualitySummary["quadrant"];
  let quadrantLabel: string;
  if (highQuality && highMaking) {
    quadrant = "elite";
    quadrantLabel = "Ofensiva de élite (buena selección + ejecución)";
  } else if (highQuality && !highMaking) {
    quadrant = "positive_regression";
    quadrantLabel = "Buena selección / frío (regresión positiva probable)";
  } else if (!highQuality && highMaking) {
    quadrant = "negative_regression";
    quadrantLabel = "Tiros difíciles / caliente (regresión negativa probable)";
  } else {
    quadrant = "poor";
    quadrantLabel = "Mala selección y ejecución";
  }

  return {
    totalAttempts,
    totalMade,
    totalPoints,
    fgPct,
    xFgPct,
    shotMakingFg,
    pps,
    xPps,
    shotMakingPps,
    efgPct,
    xEfgPct,
    deltaEfgPct: efgPct - xEfgPct,
    pointsOverExpected,
    quadrant,
    quadrantLabel,
  };
}

export interface DefenseZoneRow {
  defenderTeam: string;
  zone: FibaZone;
  attempts: number;
  made: number;
  points: number;
  totalTeamAttempts: number;
  oppFreqPct: number;
  oppFgPct: number;
  oppPps: number;
  leagueFreqPct: number;
  leagueFgPct: number;
  leaguePps: number;
  diffOppFgVsLub: number;
  diffOppFreqVsLub: number;
}

export interface RawShotForDefense {
  team: string;
  defenderTeam: string;
  zone: string;
  made: boolean;
  points: number;
  isGarbageTime?: boolean;
}

export function computeDefenseByZone(
  shots: RawShotForDefense[],
  benchmarks: ZoneBenchmark[],
  excludeGarbageTime = true
): Map<string, DefenseZoneRow[]> {
  const bMap = new Map<string, ZoneBenchmark>();
  for (const b of benchmarks) bMap.set(b.zone, b);

  const teamTotals = new Map<string, number>();
  const byTeamZone = new Map<string, { attempts: number; made: number; points: number }>();

  for (const s of shots) {
    if (excludeGarbageTime && s.isGarbageTime) continue;
    const def = s.defenderTeam.trim();
    if (!def) continue;
    teamTotals.set(def, (teamTotals.get(def) ?? 0) + 1);
    const key = `${def}||${s.zone}`;
    const cur = byTeamZone.get(key) ?? { attempts: 0, made: 0, points: 0 };
    cur.attempts += 1;
    if (s.made) {
      cur.made += 1;
      cur.points += s.points;
    }
    byTeamZone.set(key, cur);
  }

  const out = new Map<string, DefenseZoneRow[]>();
  for (const [def, tot] of teamTotals.entries()) {
    const rows: DefenseZoneRow[] = FIBA_ZONES.map((zone) => {
      const agg = byTeamZone.get(`${def}||${zone}`) ?? { attempts: 0, made: 0, points: 0 };
      const b = bMap.get(zone);
      const leagueFreqPct = b?.freqPct ?? 0;
      const leagueFgPct = b?.fgPct ?? 0;
      const leaguePps = b?.pps ?? 0;
      const oppFreqPct = tot > 0 ? (agg.attempts / tot) * 100 : 0;
      const oppFgPct = agg.attempts > 0 ? (agg.made / agg.attempts) * 100 : 0;
      const oppPps = agg.attempts > 0 ? agg.points / agg.attempts : 0;

      return {
        defenderTeam: def,
        zone,
        attempts: agg.attempts,
        made: agg.made,
        points: agg.points,
        totalTeamAttempts: tot,
        oppFreqPct,
        oppFgPct,
        oppPps,
        leagueFreqPct,
        leagueFgPct,
        leaguePps,
        diffOppFgVsLub: oppFgPct - leagueFgPct,
        diffOppFreqVsLub: oppFreqPct - leagueFreqPct,
      };
    });
    out.set(def, rows);
  }
  return out;
}

export interface MatchupZoneEdge {
  zone: FibaZone;
  offAttempts: number;
  defAttempts: number;
  offFreqPct: number;
  offFgPct: number;
  defOppFreqPct: number;
  defOppFgPct: number;
  leagueFgPct: number;
  leagueFreqPct: number;
  advantagePp: number;
  volumePressurePp: number;
  lowSample: boolean;
  flag: "foco" | "trampa" | "neutro";
}

export function computeMatchupZones(
  offense: Array<{
    zone: string;
    attempts: number;
    freqPct: number;
    fgPct: number;
    leagueFgPct: number;
    leagueFreqPct: number;
  }>,
  defense: DefenseZoneRow[]
): MatchupZoneEdge[] {
  const oMap = new Map(offense.map((r) => [r.zone, r]));
  const dMap = new Map(defense.map((r) => [r.zone, r]));

  return FIBA_ZONES.map((zone) => {
    const o = oMap.get(zone);
    const d = dMap.get(zone);
    const offAttempts = o?.attempts ?? 0;
    const defAttempts = d?.attempts ?? 0;
    const offFreqPct = o?.freqPct ?? 0;
    const offFgPct = o?.fgPct ?? 0;
    const defOppFreqPct = d?.oppFreqPct ?? 0;
    const defOppFgPct = d?.oppFgPct ?? 0;
    const leagueFgPct = d?.leagueFgPct ?? o?.leagueFgPct ?? 0;
    const leagueFreqPct = d?.leagueFreqPct ?? o?.leagueFreqPct ?? 0;

    const advantagePp = (offFgPct - leagueFgPct) + (defOppFgPct - leagueFgPct);
    const volumePressurePp = (offFreqPct - leagueFreqPct) + (defOppFreqPct - leagueFreqPct);
    const lowSample = offAttempts < 20 || defAttempts < 20;

    let flag: MatchupZoneEdge["flag"] = "neutro";
    if (!lowSample) {
      if (advantagePp >= 3.0) flag = "foco";
      else if (advantagePp <= -3.0) flag = "trampa";
    }

    return {
      zone,
      offAttempts,
      defAttempts,
      offFreqPct,
      offFgPct,
      defOppFreqPct,
      defOppFgPct,
      leagueFgPct,
      leagueFreqPct,
      advantagePp,
      volumePressurePp,
      lowSample,
      flag,
    };
  });
}
