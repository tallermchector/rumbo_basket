import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import {
  getBoxscoreJugadores,
  getEquiposPartido,
  getPartidos,
} from "../data";
import { getActiveCsvDir, resolveFixtureCsvPath } from "../csv/loader";
import type {
  BoxscoreJugadorRow,
  EquipoPartidoRow,
  PrecomputedSimulationJson,
} from "../types";
import { num, parseMin, sortFechaKey } from "../utils";
import {
  runMonteCarloFromSnapshot,
  type ActualGameData,
  type ActualPlayerStats,
  type ActualTeamStats,
  type LeagueBaseline,
  type PlayerBaseStats,
  type ScheduleGame,
  type SimulationOptions,
  type SimulationResult,
  type SimulationSnapshot,
  type TeamBaseStats,
} from "./simulator-core";

export * from "./simulator-core";

interface ScheduleCsvRow {
  Fecha: string;
  Fase: string;
  ID_Partido: string;
  Local: string;
  Visitante: string;
  Resultado_o_Hora: string;
  Estado: string;
  Sede: string;
  URL_Partido: string;
}

let cachedSchedule: ScheduleGame[] | null = null;
let cachedSchedulePath: string | null = null;

export function clearScheduleCache(): void {
  cachedSchedule = null;
  cachedSchedulePath = null;
}

function parseScoreText(text: string): { ptsLocal?: number; ptsVisitante?: number } {
  const m = String(text ?? "").trim().match(/^(\d+)\s*:\s*(\d+)$/);
  if (!m) return {};
  return { ptsLocal: Number(m[1]), ptsVisitante: Number(m[2]) };
}

/**
 * Lee el fixture completo (`partidos_lub_26_27.csv`) desde la ubicación activa
 * (`CSV_DATA_DIR`, `scripts/`, `data/` o `docs/referencia/datos/`),
 * preservando `Fecha` como texto y ordenando en calendario hemisferio sur (oct->jun).
 */
export function getScheduleGames(): ScheduleGame[] {
  const filePath = resolveFixtureCsvPath();
  if (cachedSchedule && cachedSchedulePath === filePath) return cachedSchedule;

  const boxIds = new Set(getPartidos().map((p) => num(p.ID_Partido)));

  if (!filePath || !fs.existsSync(filePath)) {
    const fallback = getPartidos().map((p) => ({
      id: num(p.ID_Partido),
      fecha: String(p.Fecha),
      fase: p.Fase,
      local: p.Local,
      visitante: p.Visitante,
      resultadoOHora: `${p.PTS_Local}:${p.PTS_Visitante}`,
      estado: "Finalizado",
      sede: p.Sede,
      urlPartido: p.URL_Partido,
      hasBoxscore: true,
      ptsLocal: num(p.PTS_Local),
      ptsVisitante: num(p.PTS_Visitante),
    }));
    cachedSchedule = fallback;
    cachedSchedulePath = filePath;
    return fallback;
  }

  const raw = fs.readFileSync(filePath, "utf-8").replace(/^\uFEFF/, "");
  const rows = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true,
    trim: true,
  }) as ScheduleCsvRow[];

  const games: ScheduleGame[] = rows
    .filter((r) => r.ID_Partido && r.Local && r.Visitante)
    .map((r) => {
      const id = Number(r.ID_Partido);
      const scores = parseScoreText(r.Resultado_o_Hora);
      return {
        id,
        fecha: String(r.Fecha ?? ""),
        fase: String(r.Fase ?? ""),
        local: String(r.Local ?? ""),
        visitante: String(r.Visitante ?? ""),
        resultadoOHora: String(r.Resultado_o_Hora ?? ""),
        estado: String(r.Estado ?? ""),
        sede: String(r.Sede ?? ""),
        urlPartido: String(r.URL_Partido ?? ""),
        hasBoxscore: boxIds.has(id),
        ptsLocal: scores.ptsLocal,
        ptsVisitante: scores.ptsVisitante,
      };
    })
    .sort((a, b) => sortFechaKey(a.fecha) - sortFechaKey(b.fecha) || a.id - b.id);

  cachedSchedule = games;
  cachedSchedulePath = filePath;
  return games;
}

/**
 * Lee una simulación precalculada por `06_simulador_backtest.py` (`simulaciones_{ID}.json`)
 * si existe en el directorio de datos activo.
 */
export function getPrecomputedSimulation(
  partidoId: number | string
): PrecomputedSimulationJson | null {
  const safeId = String(partidoId ?? "").trim();
  if (!/^\d+$/.test(safeId)) return null;

  const dir = getActiveCsvDir();
  const fullPath = path.join(dir, `simulaciones_${safeId}.json`);
  if (!fs.existsSync(fullPath)) return null;

  try {
    const raw = fs.readFileSync(fullPath, "utf-8").replace(/^\uFEFF/, "");
    return JSON.parse(raw) as PrecomputedSimulationJson;
  } catch {
    return null;
  }
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = values.reduce((s, v) => s + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function buildTeamBaseStats(equipo: string, rows: EquipoPartidoRow[], league: LeagueBaseline): TeamBaseStats {
  if (rows.length === 0) {
    return {
      equipo,
      pj: 0,
      pace: league.pace,
      paceStd: 4.0,
      ortg: league.ortg,
      drtg: league.drtg,
      efg: league.efg,
      efgStd: 5.5,
      p3Pct: 33.5,
      p3Std: 7.5,
      tlPct: 73.0,
      tlStd: 7.0,
      tov: league.tov,
      tovStd: 3.5,
      orb: league.orb,
      orbStd: 5.0,
      drb: 100 - league.orb,
      ftr: 28,
      ptsPintura: 34,
      ptsContraataque: 11,
      ptsTrasPerdida: 14,
      p2Ar: 60,
      p3Ar: 40,
    };
  }

  const paceVals = rows.map((r) => num(r.Posesiones_Est));
  const efgVals = rows.map((r) => num(r["eFG%"]));
  const p3Vals = rows.map((r) => num(r["3P%"]));
  const tlVals = rows.map((r) => num(r["TL%"]));
  const tovVals = rows.map((r) => num(r["TOV%"]));
  const orbVals = rows.map((r) => num(r["ORB%"]));
  const p3ArAvg = mean(rows.map((r) => num(r["3PAr"])));

  return {
    equipo,
    pj: rows.length,
    pace: mean(paceVals),
    paceStd: Math.max(2.5, stdDev(paceVals)),
    ortg: mean(rows.map((r) => num(r.ORtg))),
    drtg: mean(rows.map((r) => num(r.DRtg))),
    efg: mean(efgVals),
    efgStd: Math.max(3.5, stdDev(efgVals)),
    p3Pct: mean(p3Vals),
    p3Std: Math.max(5.5, stdDev(p3Vals)),
    tlPct: mean(tlVals),
    tlStd: Math.max(4.5, stdDev(tlVals)),
    tov: mean(tovVals),
    tovStd: Math.max(2.5, stdDev(tovVals)),
    orb: mean(orbVals),
    orbStd: Math.max(3.5, stdDev(orbVals)),
    drb: mean(rows.map((r) => num(r["DRB%"]))),
    ftr: mean(rows.map((r) => num(r.FTr))),
    ptsPintura: mean(rows.map((r) => num(r.PTS_Pintura))),
    ptsContraataque: mean(rows.map((r) => num(r.PTS_Contraataque))),
    ptsTrasPerdida: mean(rows.map((r) => num(r.PTS_Tras_Perdida))),
    p2Ar: Math.max(0, 100 - p3ArAvg),
    p3Ar: p3ArAvg,
  };
}

function buildTopPlayers(equipo: string, preBox: BoxscoreJugadorRow[]): PlayerBaseStats[] {
  const byPlayer = new Map<string, BoxscoreJugadorRow[]>();
  for (const r of preBox) {
    if (r.Equipo !== equipo) continue;
    if (parseMin(r.MIN) <= 0) continue;
    const arr = byPlayer.get(r.Jugador) ?? [];
    arr.push(r);
    byPlayer.set(r.Jugador, arr);
  }

  const list: PlayerBaseStats[] = [];
  for (const [jugador, rows] of byPlayer.entries()) {
    if (rows.length < 2) continue;
    const last = rows[rows.length - 1];
    const ptsVals = rows.map((r) => num(r.PTS));
    const rebVals = rows.map((r) => num(r.REB));
    const astVals = rows.map((r) => num(r.AST));
    const p3Vals = rows.map((r) => num(r["3PM"]));
    const tovVals = rows.map((r) => num(r.TOV));
    const effVals = rows.map((r) => num(r.EFF));

    list.push({
      jugador,
      equipo,
      camiseta: num(last?.Camiseta),
      posicion: last?.Posicion || "—",
      pj: rows.length,
      minAvg: mean(rows.map((r) => parseMin(r.MIN))),
      ptsAvg: mean(ptsVals),
      ptsStd: Math.max(1.8, stdDev(ptsVals)),
      rebAvg: mean(rebVals),
      rebStd: Math.max(0.9, stdDev(rebVals)),
      astAvg: mean(astVals),
      astStd: Math.max(0.7, stdDev(astVals)),
      p3mAvg: mean(p3Vals),
      p3mStd: Math.max(0.5, stdDev(p3Vals)),
      tovAvg: mean(tovVals),
      tovStd: Math.max(0.5, stdDev(tovVals)),
      effAvg: mean(effVals),
      effStd: Math.max(2.5, stdDev(effVals)),
    });
  }

  return list.sort((a, b) => b.minAvg - a.minAvg).slice(0, 8);
}

/**
 * Construye el snapshot pre-partido con regla estricta anti-fuga de datos:
 * si el partido objetivo existe en `data/partidos.csv`, excluye obligatoriamente
 * ese partido y todos los partidos de la misma fecha o posteriores (`sortFechaKey >= targetKey`).
 */
export function buildSimulationSnapshot(partidoId: number): SimulationSnapshot | null {
  const schedule = getScheduleGames();
  const target = schedule.find((g) => g.id === partidoId);
  if (!target) return null;

  const allPartidos = getPartidos();
  const allEq = getEquiposPartido();
  const allBox = getBoxscoreJugadores();

  const playedTarget = allPartidos.find((p) => num(p.ID_Partido) === partidoId);
  const mode = playedTarget ? "backtest" : "future";
  const targetKey = sortFechaKey(playedTarget?.Fecha ?? target.fecha);

  // Regla anti-trampa estricta: en backtest excluimos targetId y fechas >= targetKey;
  // en partidos futuros usamos todos los partidos previos (< targetKey).
  const preGames = allPartidos.filter((p) => {
    const id = num(p.ID_Partido);
    if (id === partidoId) return false;
    return sortFechaKey(p.Fecha) < targetKey;
  });
  const preGameIdsSet = new Set(preGames.map((p) => num(p.ID_Partido)));

  const preEq = allEq.filter((r) => preGameIdsSet.has(num(r.ID_Partido)));
  const preBox = allBox.filter((r) => preGameIdsSet.has(num(r.ID_Partido)));

  const league: LeagueBaseline = {
    ortg: preEq.length ? mean(preEq.map((r) => num(r.ORtg))) : 105,
    drtg: preEq.length ? mean(preEq.map((r) => num(r.DRtg))) : 105,
    pace: preEq.length ? mean(preEq.map((r) => num(r.Posesiones_Est))) : 75,
    efg: preEq.length ? mean(preEq.map((r) => num(r["eFG%"]))) : 51,
    tov: preEq.length ? mean(preEq.map((r) => num(r["TOV%"]))) : 16,
    orb: preEq.length ? mean(preEq.map((r) => num(r["ORB%"]))) : 28,
  };

  const homeRows = preEq
    .filter((r) => r.Equipo === target.local)
    .sort((a, b) => sortFechaKey(a.Fecha) - sortFechaKey(b.Fecha));
  const awayRows = preEq
    .filter((r) => r.Equipo === target.visitante)
    .sort((a, b) => sortFechaKey(a.Fecha) - sortFechaKey(b.Fecha));

  const homeSeason = buildTeamBaseStats(target.local, homeRows, league);
  const homeL5 = buildTeamBaseStats(target.local, homeRows.slice(-5), league);
  const awaySeason = buildTeamBaseStats(target.visitante, awayRows, league);
  const awayL5 = buildTeamBaseStats(target.visitante, awayRows.slice(-5), league);

  const homePlayers = buildTopPlayers(target.local, preBox);
  const awayPlayers = buildTopPlayers(target.visitante, preBox);

  let actual: ActualGameData | null = null;
  if (playedTarget) {
    const eqRows = allEq.filter((r) => num(r.ID_Partido) === partidoId);
    const locRow = eqRows.find((r) => r.Equipo === target.local);
    const visRow = eqRows.find((r) => r.Equipo === target.visitante);

    const toActualTeam = (teamName: string, row: EquipoPartidoRow | undefined, isHome: boolean): ActualTeamStats => ({
      equipo: teamName,
      pts: isHome ? num(playedTarget.PTS_Local) : num(playedTarget.PTS_Visitante),
      q1: isHome ? num(playedTarget.Q1_Local) : num(playedTarget.Q1_Visita),
      q2: isHome ? num(playedTarget.Q2_Local) : num(playedTarget.Q2_Visita),
      q3: isHome ? num(playedTarget.Q3_Local) : num(playedTarget.Q3_Visita),
      q4: isHome ? num(playedTarget.Q4_Local) : num(playedTarget.Q4_Visita),
      ot: isHome ? num(playedTarget.OT_Local) : num(playedTarget.OT_Visita),
      efg: row ? num(row["eFG%"]) : undefined,
      p3Pct: row ? num(row["3P%"]) : undefined,
      tlPct: row ? num(row["TL%"]) : undefined,
      tov: row ? num(row["TOV%"]) : undefined,
      orb: row ? num(row["ORB%"]) : undefined,
      drb: row ? num(row["DRB%"]) : undefined,
      ftr: row ? num(row.FTr) : undefined,
      ptsPintura: row ? num(row.PTS_Pintura) : undefined,
      ptsContraataque: row ? num(row.PTS_Contraataque) : undefined,
      ptsTrasPerdida: row ? num(row.PTS_Tras_Perdida) : undefined,
    });

    const players: ActualPlayerStats[] = allBox
      .filter((r) => num(r.ID_Partido) === partidoId && parseMin(r.MIN) > 0)
      .map((r) => ({
        jugador: r.Jugador,
        equipo: r.Equipo,
        pts: num(r.PTS),
        reb: num(r.REB),
        ast: num(r.AST),
        p3m: num(r["3PM"]),
        tov: num(r.TOV),
        eff: num(r.EFF),
      }));

    actual = {
      ptsLocal: num(playedTarget.PTS_Local),
      ptsVisitante: num(playedTarget.PTS_Visitante),
      enOt: num(playedTarget.En_OT) > 0,
      local: toActualTeam(target.local, locRow, true),
      visitante: toActualTeam(target.visitante, visRow, false),
      players,
    };
  }

  return {
    partidoId: target.id,
    fecha: playedTarget?.Fecha ?? target.fecha,
    fase: target.fase,
    sede: target.sede,
    local: target.local,
    visitante: target.visitante,
    mode,
    targetFechaKey: targetKey,
    preGamesCount: preGames.length,
    preGameIds: Array.from(preGameIdsSet),
    league,
    homeSeason,
    homeL5,
    awaySeason,
    awayL5,
    homePlayers,
    awayPlayers,
    actual,
  };
}

export function simulatePartido(
  partidoId: number,
  options: SimulationOptions = {}
): SimulationResult | null {
  const snapshot = buildSimulationSnapshot(partidoId);
  if (!snapshot) return null;
  return runMonteCarloFromSnapshot(snapshot, options);
}
