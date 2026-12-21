import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { resolveCsvDataDir } from "../env";
import type {
  BoxscoreJugadorRow,
  ConexionAsistenciaRow,
  EquipoPartidoRow,
  PartidoRow,
  PerfilJugadorFubbRow,
  QuintetoRow,
  ShotChartZonaRow,
  TendenciaPbpEquipoRow,
  TiroAsistidoJugadorRow,
  ZonaEquipoRow,
  ZonaJugadorRow,
  ZonaLigaBenchmarkRow,
} from "../types";
import type { PbpEventInput } from "../analytics/pbp";
import { parseClockSec, isGarbageTime, isClutchTime } from "../analytics/pbp";
import { safeNum } from "../analytics/integrity";

const STRING_COLUMNS = new Set([
  "Fecha",
  "Equipo",
  "Rival",
  "Local",
  "Visitante",
  "Jugador",
  "Jugador_Completo",
  "Condicion",
  "Codigo",
  "Cod_Local",
  "Cod_Visitante",
  "Fase",
  "Sede",
  "DT_Local",
  "DT_Visitante",
  "URL_Partido",
  "Posicion",
  "MIN",
  "Quinteto",
  "Asistente",
  "Anotador",
  "Tipo",
  "Subtipo",
  "Zona",
  "Camiseta",
  "Reloj",
  "Accion",
  "Qualifiers",
  "Arbitro_1",
  "Arbitro_2",
  "Arbitro_3",
  "ID_Jugador_FUBB",
  "Competition_ID",
  "Nombre",
  "Fecha_Nacimiento",
  "Nacionalidad",
  "Altura",
  "URL_Foto",
  "Foto_Local",
  "URL_Perfil",
]);

const csvCache = new Map<string, unknown[]>();
let cachedDir: string | null = null;

export function clearCsvCache(): void {
  csvCache.clear();
  cachedDir = null;
}

export function getActiveCsvDir(): string {
  if (!cachedDir) cachedDir = resolveCsvDataDir();
  return cachedDir;
}

export function readCsvFile<T>(filename: string, dirOverride?: string): T[] {
  const dir = dirOverride ?? getActiveCsvDir();
  const cacheKey = `${dir}::${filename}`;
  if (csvCache.has(cacheKey)) {
    return csvCache.get(cacheKey) as T[];
  }

  const fullPath = path.join(dir, filename);
  if (!fs.existsSync(fullPath)) {
    return [];
  }

  const raw = fs.readFileSync(fullPath, "utf-8").replace(/^\uFEFF/, "");
  const records = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true,
    trim: true,
  }) as Array<Record<string, string>>;

  const typed = records.map((r) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(r)) {
      if (k === "MIN") {
        const trimmed = String(v ?? "").trim();
        if (trimmed.includes(":")) {
          out[k] = trimmed;
        } else {
          const parsedNum = Number(trimmed);
          out[k] = Number.isFinite(parsedNum) && trimmed !== "" ? parsedNum : trimmed;
        }
      } else if (STRING_COLUMNS.has(k) || k.startsWith("Arbitro_")) {
        out[k] = String(v ?? "");
      } else {
        const trimmed = String(v ?? "").trim();
        if (trimmed === "") {
          out[k] = null;
        } else {
          const parsedNum = Number(trimmed);
          out[k] = Number.isFinite(parsedNum) ? parsedNum : trimmed;
        }
      }
    }
    return out as T;
  });

  csvCache.set(cacheKey, typed);
  return typed;
}

export interface CsvPbpRawRow {
  ID_Partido: number;
  Fecha?: string;
  Periodo: number;
  Reloj: string;
  Score_Local?: number;
  Score_Visita?: number;
  PTS_Local?: number;
  PTS_Visita?: number;
  Ventaja: number;
  Equipo: string;
  Jugador: string;
  Camiseta: string;
  Accion: string;
  Subtipo: string;
  Exito: number;
  Qualifiers: string;
  ActionNumber: number;
}

export function resolveFixtureCsvPath(): string | null {
  const cwd = process.cwd();
  const activeDir = getActiveCsvDir();
  const candidates = [
    path.join(activeDir, "partidos_lub_26_27.csv"),
    path.join(path.dirname(activeDir), "partidos_lub_26_27.csv"),
    path.join(cwd, "scripts", "partidos_lub_26_27.csv"),
    path.join(cwd, "data", "partidos_lub_26_27.csv"),
    path.join(cwd, "docs", "referencia", "datos", "partidos_lub_26_27.csv"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

export function loadAllCsvDatasets(dirOverride?: string) {
  const dir = dirOverride ?? getActiveCsvDir();
  return {
    dir,
    partidos: readCsvFile<PartidoRow>("partidos.csv", dir),
    equiposPartido: readCsvFile<EquipoPartidoRow>("equipos_por_partido.csv", dir),
    boxscoreJugadores: readCsvFile<BoxscoreJugadorRow>("boxscore_jugadores.csv", dir),
    shotChartZonas: readCsvFile<ShotChartZonaRow>("shot_chart_zonas.csv", dir),
    quintetos: readCsvFile<QuintetoRow>("quintetos.csv", dir),
    conexionesAsistencias: readCsvFile<ConexionAsistenciaRow>("conexiones_asistencias.csv", dir),
    tendenciasPbp: readCsvFile<TendenciaPbpEquipoRow>("tendencias_pbp_equipo.csv", dir),
    tirosAsistidos: readCsvFile<TiroAsistidoJugadorRow>("tiros_asistidos_jugador.csv", dir),
    zonasBenchmark: readCsvFile<ZonaLigaBenchmarkRow>("zonas_liga_benchmark.csv", dir),
    zonasEquipo: readCsvFile<ZonaEquipoRow>("zonas_por_equipo.csv", dir),
    zonasJugador: readCsvFile<ZonaJugadorRow>("zonas_por_jugador.csv", dir),
    perfilesJugadores: readCsvFile<PerfilJugadorFubbRow>("perfiles_jugadores_fubb.csv", dir),
  };
}

export function loadPbpEventsFromCsv(dirOverride?: string): Array<PbpEventInput & { clockSec: number; isGarbageTime: boolean; isClutch: boolean }> {
  const rows = readCsvFile<CsvPbpRawRow>("pbp.csv", dirOverride);
  return rows.map((r) => {
    const period = safeNum(r.Periodo, 1);
    const clock = String(r.Reloj ?? "00:00");
    const clockSec = parseClockSec(clock);
    const lead = safeNum(r.Ventaja, 0);
    return {
      gameId: String(r.ID_Partido),
      actionNumber: safeNum(r.ActionNumber, 0),
      period,
      clock,
      clockSec,
      scoreHome: safeNum(r.Score_Local ?? r.PTS_Local, 0),
      scoreAway: safeNum(r.Score_Visita ?? r.PTS_Visita, 0),
      lead,
      team: String(r.Equipo ?? ""),
      playerShort: String(r.Jugador ?? ""),
      jersey: String(r.Camiseta ?? ""),
      action: String(r.Accion ?? ""),
      subtype: String(r.Subtipo ?? ""),
      success: safeNum(r.Exito, 0),
      qualifiers: String(r.Qualifiers ?? ""),
      isGarbageTime: isGarbageTime(period, lead),
      isClutch: isClutchTime(period, clockSec, lead),
    };
  });
}

export function hasPbpCsv(dirOverride?: string): boolean {
  const dir = dirOverride ?? getActiveCsvDir();
  return fs.existsSync(path.join(dir, "pbp.csv"));
}
