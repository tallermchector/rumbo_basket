import {
  getBoxscoreJugadores,
  getEquiposPartido,
  getPartidos,
  getShotChartZonas,
  getTeamSummaries,
  getTirosAsistidosJugador,
  getZonasLigaBenchmark,
  getZonasPorEquipo,
  getZonasPorJugador,
} from "@/lib/data";
import { loadPbpEventsFromCsv, hasPbpCsv } from "@/lib/csv/loader";
import {
  classifyPlayerArchetype,
  computeDefenseByZone,
  computeMatchupZones,
  computeOnOffFromPbp,
  computePercentile,
  computeShotQuality,
  computeTeamSplits,
  type ArchetypeResult,
  type DefenseZoneRow,
  type FibaZone,
  type GameRosterInput,
  type MatchupZoneEdge,
  type PbpEventInput,
  type PlayerOnOffStats,
  type ShotQualitySummary,
  type TeamSplitGameInput,
  type TeamSplitsReport,
  type ZoneBenchmark,
} from "@/lib/analytics";
import { parseMin, safeNum } from "@/lib/analytics/integrity";

let cachedOnOff: Map<string, PlayerOnOffStats> | null = null;
let cachedDefenseZones: Map<string, DefenseZoneRow[]> | null = null;

export function clearAdvancedCache(): void {
  cachedOnOff = null;
  cachedDefenseZones = null;
}

export function getNormalizedBenchmarks(): ZoneBenchmark[] {
  return getZonasLigaBenchmark().map((b) => ({
    zone: b.Zona as FibaZone,
    attempts: safeNum(b.Intentos),
    made: safeNum(b.Convertidos),
    points: safeNum(b.Puntos),
    freqPct: safeNum(b["Frec_Liga%"]),
    fgPct: safeNum(b["FG_Liga%"]),
    pps: safeNum(b.PPS_Liga),
  }));
}

/**
 * Capa 1: Defensa por 5 zonas concedida al rival.
 */
export function getDefenseZonesByTeam(team: string): DefenseZoneRow[] {
  if (!cachedDefenseZones) {
    const partidos = getPartidos();
    const gameTeams = new Map<string, { home: string; away: string }>();
    for (const p of partidos) {
      gameTeams.set(String(p.ID_Partido), { home: p.Local, away: p.Visitante });
    }
    const shots = getShotChartZonas().map((s) => {
      const gt = gameTeams.get(String(s.ID_Partido));
      const defenderTeam = gt ? (gt.home === s.Equipo ? gt.away : gt.home) : "";
      return {
        team: s.Equipo,
        defenderTeam,
        zone: s.Zona,
        made: safeNum(s.Anotado) === 1,
        points: safeNum(s.Puntos_Tiro, 2),
      };
    });
    cachedDefenseZones = computeDefenseByZone(shots, getNormalizedBenchmarks(), false);
  }
  return cachedDefenseZones.get(team) ?? [];
}

/**
 * Capa 1: Cruce bidireccional de 5 zonas FIBA para matchup A vs B.
 */
export function getMatchupZoneEdges(teamA: string, teamB: string): {
  aToB: MatchupZoneEdge[];
  bToA: MatchupZoneEdge[];
} {
  const allOff = getZonasPorEquipo();
  const mapOff = (team: string) =>
    allOff
      .filter((z) => z.Equipo === team)
      .map((z) => ({
        zone: z.Zona,
        attempts: safeNum(z.Intentos),
        freqPct: safeNum(z["Frec%"]),
        fgPct: safeNum(z["FG%"]),
        leagueFgPct: safeNum(z["FG_Liga%"]),
        leagueFreqPct: safeNum(z["Frec_Liga%"]),
      }));

  return {
    aToB: computeMatchupZones(mapOff(teamA), getDefenseZonesByTeam(teamB)),
    bToA: computeMatchupZones(mapOff(teamB), getDefenseZonesByTeam(teamA)),
  };
}

/**
 * Capa 2: Impacto On/Off por jugador desde pbp.csv (sin garbage time).
 */
export function getAllOnOffStats(): Map<string, PlayerOnOffStats> {
  if (cachedOnOff) return cachedOnOff;
  if (!hasPbpCsv()) {
    cachedOnOff = new Map();
    return cachedOnOff;
  }

  const partidos = getPartidos();
  const box = getBoxscoreJugadores();
  const pbpAll = loadPbpEventsFromCsv();

  const eventsByGame = new Map<string, PbpEventInput[]>();
  for (const ev of pbpAll) {
    const arr = eventsByGame.get(ev.gameId) ?? [];
    arr.push(ev);
    eventsByGame.set(ev.gameId, arr);
  }

  const playersByGame = new Map<string, GameRosterInput["players"]>();
  for (const b of box) {
    const gid = String(b.ID_Partido);
    const arr = playersByGame.get(gid) ?? [];
    arr.push({
      team: b.Equipo,
      fullName: b.Jugador,
      jersey: String(b.Camiseta ?? ""),
      isStarter: safeNum(b.Titular) === 1,
      minutesDec: parseMin(b.MIN),
    });
    playersByGame.set(gid, arr);
  }

  const games: GameRosterInput[] = partidos.map((p) => ({
    gameId: String(p.ID_Partido),
    homeTeam: p.Local,
    awayTeam: p.Visitante,
    players: playersByGame.get(String(p.ID_Partido)) ?? [],
  }));

  cachedOnOff = computeOnOffFromPbp(games, eventsByGame);
  return cachedOnOff;
}

export function getPlayerOnOff(team: string, player: string): PlayerOnOffStats | null {
  return getAllOnOffStats().get(`${team}||${player}`) ?? null;
}

/**
 * Capa 3: Shot Quality (xFG%, xPPS, Shot Making) para equipo o jugador.
 */
export function getTeamShotQuality(team: string): ShotQualitySummary {
  const zones = getZonasPorEquipo()
    .filter((z) => z.Equipo === team)
    .map((z) => ({
      zone: z.Zona,
      attempts: safeNum(z.Intentos),
      made: safeNum(z.Convertidos),
      points: safeNum(z.Puntos),
    }));
  return computeShotQuality(zones, getNormalizedBenchmarks());
}

export function getPlayerShotQuality(team: string, player: string): ShotQualitySummary {
  const zones = getZonasPorJugador()
    .filter((z) => z.Equipo === team && z.Jugador === player)
    .map((z) => ({
      zone: z.Zona,
      attempts: safeNum(z.Intentos),
      made: safeNum(z.Convertidos),
      points: safeNum(z.Puntos),
    }));
  return computeShotQuality(zones, getNormalizedBenchmarks());
}

/**
 * Capa 4: Splits contextuales de equipo (V/D, Local/Visita, vs Top/Bottom 50%, L5).
 */
export function getTeamSplits(team: string): TeamSplitsReport {
  const summaries = getTeamSummaries();
  const half = Math.ceil(summaries.length / 2);
  const topTeams = new Set(summaries.slice(0, half).map((s) => s.equipo));

  const eq = getEquiposPartido();
  const byGame = new Map<string, typeof eq>();
  for (const r of eq) {
    const gid = String(r.ID_Partido);
    const arr = byGame.get(gid) ?? [];
    arr.push(r);
    byGame.set(gid, arr);
  }

  const pairs: TeamSplitGameInput[] = [];
  for (const r of eq) {
    if (r.Equipo !== team) continue;
    const gameRows = byGame.get(String(r.ID_Partido)) ?? [];
    const opp = gameRows.find((x) => x.Equipo !== team);
    if (!opp) continue;

    pairs.push({
      gameId: String(r.ID_Partido),
      fecha: r.Fecha,
      opponent: r.Rival,
      isHome: r.Condicion.toLowerCase().includes("local"),
      won: safeNum(r.Gano) === 1,
      possEst: safeNum(r.Posesiones_Est),
      team: {
        pts: safeNum(r.PTS),
        fgm: safeNum(r.FGM),
        fga: safeNum(r.FGA),
        p2m: safeNum(r["2PM"]),
        p2a: safeNum(r["2PA"]),
        p3m: safeNum(r["3PM"]),
        p3a: safeNum(r["3PA"]),
        ftm: safeNum(r.FTM),
        fta: safeNum(r.FTA),
        orb: safeNum(r.RO),
        drb: safeNum(r.RD),
        tov: safeNum(r.TOV),
        ast: safeNum(r.AST),
        stl: safeNum(r.ROB),
        blk: safeNum(r.TAP),
        pf: safeNum(r.FP),
        pfr: safeNum(r.FR),
      },
      opp: {
        pts: safeNum(opp.PTS),
        fgm: safeNum(opp.FGM),
        fga: safeNum(opp.FGA),
        p2m: safeNum(opp["2PM"]),
        p2a: safeNum(opp["2PA"]),
        p3m: safeNum(opp["3PM"]),
        p3a: safeNum(opp["3PA"]),
        ftm: safeNum(opp.FTM),
        fta: safeNum(opp.FTA),
        orb: safeNum(opp.RO),
        drb: safeNum(opp.RD),
        tov: safeNum(opp.TOV),
        ast: safeNum(opp.AST),
        stl: safeNum(opp.ROB),
        blk: safeNum(opp.TAP),
        pf: safeNum(opp.FP),
        pfr: safeNum(opp.FR),
      },
    });
  }

  return computeTeamSplits(pairs, topTeams);
}

/**
 * Capa 5: Arquetipo táctico determinista de un jugador.
 */
export function getPlayerArchetype(team: string, player: string): ArchetypeResult {
  const rows = getBoxscoreJugadores().filter((r) => r.Equipo === team && r.Jugador === player);
  const games = rows.length;
  const minTotal = rows.reduce((s, r) => s + parseMin(r.MIN), 0);
  const fga = rows.reduce((s, r) => s + safeNum(r.FGA), 0);
  const fta = rows.reduce((s, r) => s + safeNum(r.FTA), 0);
  const tov = rows.reduce((s, r) => s + safeNum(r.TOV), 0);
  const ast = rows.reduce((s, r) => s + safeNum(r.AST), 0);
  const reb = rows.reduce((s, r) => s + safeNum(r.REB), 0);
  const orb = rows.reduce((s, r) => s + safeNum(r.RO), 0);
  const stl = rows.reduce((s, r) => s + safeNum(r.ROB), 0);
  const p3a = rows.reduce((s, r) => s + safeNum(r["3PA"]), 0);
  const position = rows[0]?.Posicion ?? "";

  const zones = getZonasPorJugador().filter((z) => z.Equipo === team && z.Jugador === player);
  const paintFga = zones
    .filter((z) => z.Zona === "Aro / Zona Restringida" || z.Zona === "Pintura No Restringida")
    .reduce((s, z) => s + safeNum(z.Intentos), 0);

  const astRow = getTirosAsistidosJugador().find((a) => a.Equipo === team && a.Jugador === player);
  const totalConv = safeNum(astRow?.["2P_Conv"]) + safeNum(astRow?.["3P_Conv"]);
  const totalAsist = safeNum(astRow?.["2P_Asist"]) + safeNum(astRow?.["3P_Asist"]);
  const pctAssistedTotal = totalConv > 0 ? (totalAsist / totalConv) * 100 : 0;
  const pctAssisted3P = safeNum(astRow?.["3P_Asist%"]);

  const onOff = getPlayerOnOff(team, player);

  return classifyPlayerArchetype({
    games,
    minTotal,
    position,
    fga,
    fta,
    tov,
    ast,
    reb,
    orb,
    stl,
    p3a,
    paintFga,
    pctAssistedTotal,
    pctAssisted3P,
    deltaDrtgOnOff: onOff && !onOff.lowSample ? onOff.deltaDrtg : null,
  });
}

export function getTeamPercentileMap(team: string) {
  const all = getTeamSummaries();
  const me = all.find((t) => t.equipo === team);
  if (!me) return null;
  return {
    ortg: computePercentile(me.ortg, all.map((t) => t.ortg), true),
    drtg: computePercentile(me.drtg, all.map((t) => t.drtg), false),
    netRtg: computePercentile(me.netRtg, all.map((t) => t.netRtg), true),
    efg: computePercentile(me.efg, all.map((t) => t.efg), true),
    tovPct: computePercentile(me.tov, all.map((t) => t.tov), false),
    orbPct: computePercentile(me.orb, all.map((t) => t.orb), true),
    drbPct: computePercentile(me.drb, all.map((t) => t.drb), true),
    ftr: computePercentile(me.ftr, all.map((t) => t.ftr), true),
    pace: computePercentile(me.pace, all.map((t) => t.pace), true),
  };
}
