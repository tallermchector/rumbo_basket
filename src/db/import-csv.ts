import { getDb } from "./index";
import {
  games,
  pbpEvents,
  playerGameStats,
  shots,
  syncLogs,
  teamGameStats,
  teamSanctions,
} from "./schema";
import { loadAllCsvDatasets, loadPbpEventsFromCsv } from "@/lib/csv/loader";
import { SANCIONES_LUB_26_27, parseMin, safeNum, sortFechaValue } from "@/lib/analytics/integrity";

export async function importCsvDirectoryToPostgres(dirOverride?: string) {
  const db = getDb();
  const data = loadAllCsvDatasets(dirOverride);
  const pbpRows = loadPbpEventsFromCsv(data.dir);

  const gameTeams = new Map<string, { home: string; away: string }>();
  for (const p of data.partidos) {
    gameTeams.set(String(p.ID_Partido), { home: p.Local, away: p.Visitante });
  }

  // Upsert games
  for (const p of data.partidos) {
    const id = String(p.ID_Partido);
    await db
      .insert(games)
      .values({
        id,
        fecha: p.Fecha,
        seasonSortKey: sortFechaValue(p.Fecha),
        fase: p.Fase || "Clasificatorio LUB 26/27",
        sede: p.Sede || "",
        homeTeam: p.Local,
        homeCode: p.Cod_Local || "",
        homeScore: safeNum(p.PTS_Local),
        awayTeam: p.Visitante,
        awayCode: p.Cod_Visitante || "",
        awayScore: safeNum(p.PTS_Visitante),
        homeCoach: p.DT_Local || "",
        awayCoach: p.DT_Visitante || "",
        q1Home: safeNum(p.Q1_Local),
        q2Home: safeNum(p.Q2_Local),
        q3Home: safeNum(p.Q3_Local),
        q4Home: safeNum(p.Q4_Local),
        otHome: safeNum(p.OT_Local),
        q1Away: safeNum(p.Q1_Visita),
        q2Away: safeNum(p.Q2_Visita),
        q3Away: safeNum(p.Q3_Visita),
        q4Away: safeNum(p.Q4_Visita),
        otAway: safeNum(p.OT_Visita),
        isOt: safeNum(p.En_OT) === 1,
        leadChanges: safeNum(p.Cambios_Liderazgo),
        ties: safeNum(p.Empates),
        referee1: p.Arbitro_1 || "",
        referee2: p.Arbitro_2 || "",
        referee3: p.Arbitro_3 || "",
        sourceUrl: p.URL_Partido || "",
      })
      .onConflictDoUpdate({
        target: games.id,
        set: {
          fecha: p.Fecha,
          seasonSortKey: sortFechaValue(p.Fecha),
          homeScore: safeNum(p.PTS_Local),
          awayScore: safeNum(p.PTS_Visitante),
          syncedAt: new Date(),
        },
      });
  }

  // Team game stats
  for (const r of data.equiposPartido) {
    await db
      .insert(teamGameStats)
      .values({
        gameId: String(r.ID_Partido),
        fecha: r.Fecha,
        team: r.Equipo,
        opponent: r.Rival,
        isHome: r.Condicion.toLowerCase().includes("local"),
        won: safeNum(r.Gano) === 1,
        pts: safeNum(r.PTS),
        ptsOpp: safeNum(r.PTS_Rival),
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
        rebTot: safeNum(r.REB_Tot),
        rebTeam: safeNum((r as unknown as Record<string, unknown>).REB_Equipo),
        ast: safeNum(r.AST),
        tov: safeNum(r.TOV),
        stl: safeNum(r.ROB),
        blk: safeNum(r.TAP),
        pf: safeNum(r.FP),
        pfr: safeNum(r.FR),
        ptsPaint: safeNum(r.PTS_Pintura),
        ptsOffTov: safeNum(r.PTS_Tras_Perdida),
        ptsSecondChance: safeNum(r.PTS_2da_Oportunidad),
        ptsFastbreak: safeNum(r.PTS_Contraataque),
        ptsBench: safeNum(r.PTS_Banco),
        maxLead: safeNum(r.Max_Ventaja),
        maxRun: safeNum(r.Max_Racha),
        minLeading: safeNum((r as unknown as Record<string, unknown>).Min_Ganando),
        estPossessions: safeNum(r.Posesiones_Est),
        efgPct: safeNum(r["eFG%"]),
        tsPct: safeNum(r["TS%"]),
        tovPct: safeNum(r["TOV%"]),
        orbPct: safeNum(r["ORB%"]),
        drbPct: safeNum(r["DRB%"]),
        ftr: safeNum(r.FTr),
        p3ar: safeNum(r["3PAr"]),
        astPct: safeNum(r["AST%"]),
        ortg: safeNum(r.ORtg),
        drtg: safeNum(r.DRtg),
        netRtg: safeNum(r.NetRtg),
        eff: safeNum(r.EFF),
      })
      .onConflictDoNothing();
  }

  // Player game stats in chunks
  const playerChunkSize = 250;
  for (let i = 0; i < data.boxscoreJugadores.length; i += playerChunkSize) {
    const chunk = data.boxscoreJugadores.slice(i, i + playerChunkSize).map((p) => ({
      gameId: String(p.ID_Partido),
      fecha: p.Fecha,
      team: p.Equipo,
      playerName: p.Jugador,
      jersey: String(p.Camiseta ?? ""),
      position: p.Posicion || "",
      isStarter: safeNum(p.Titular) === 1,
      minutesRaw: p.MIN || "0:00",
      minutesDec: parseMin(p.MIN),
      pts: safeNum(p.PTS),
      fgm: safeNum(p.FGM),
      fga: safeNum(p.FGA),
      p2m: safeNum(p["2PM"]),
      p2a: safeNum(p["2PA"]),
      p3m: safeNum(p["3PM"]),
      p3a: safeNum(p["3PA"]),
      ftm: safeNum(p.FTM),
      fta: safeNum(p.FTA),
      orb: safeNum(p.RO),
      drb: safeNum(p.RD),
      reb: safeNum(p.REB),
      ast: safeNum(p.AST),
      tov: safeNum(p.TOV),
      stl: safeNum(p.ROB),
      blk: safeNum(p.TAP),
      blkRec: safeNum((p as unknown as Record<string, unknown>).TAP_Rec),
      pf: safeNum(p.FP),
      pfr: safeNum(p.FR),
      plusMinus: safeNum(p.PlusMinus),
      eff: safeNum(p.EFF),
      efgPct: safeNum(p["eFG%"]),
      tsPct: safeNum(p["TS%"]),
    }));
    if (chunk.length > 0) {
      await db.insert(playerGameStats).values(chunk).onConflictDoNothing();
    }
  }

  // Shots in chunks
  const shotChunkSize = 400;
  for (let i = 0; i < data.shotChartZonas.length; i += shotChunkSize) {
    const chunk = data.shotChartZonas.slice(i, i + shotChunkSize).map((s) => {
      const gt = gameTeams.get(String(s.ID_Partido));
      const defenderTeam = gt ? (gt.home === s.Equipo ? gt.away : gt.home) : "";
      return {
        gameId: String(s.ID_Partido),
        actionNumber: safeNum(s.ActionNumber),
        fecha: s.Fecha,
        team: s.Equipo,
        defenderTeam,
        playerShort: s.Jugador,
        playerFull: s.Jugador_Completo || s.Jugador,
        jersey: String(s.Camiseta ?? ""),
        period: safeNum(s.Periodo, 1),
        shotType: s.Tipo || "2pt",
        subtype: s.Subtipo || "",
        made: safeNum(s.Anotado) === 1,
        x: safeNum(s.X),
        y: safeNum(s.Y),
        zone: s.Zona,
        distM: safeNum(s.Dist_M),
        shotPoints: safeNum(s.Puntos_Tiro, 2),
        isAssisted: false,
        isGarbageTime: false,
      };
    });
    if (chunk.length > 0) {
      await db.insert(shots).values(chunk).onConflictDoNothing();
    }
  }

  // PBP in chunks
  const pbpChunkSize = 500;
  for (let i = 0; i < pbpRows.length; i += pbpChunkSize) {
    const chunk = pbpRows.slice(i, i + pbpChunkSize).map((e) => ({
      gameId: e.gameId,
      actionNumber: e.actionNumber,
      period: e.period,
      clock: e.clock,
      clockSec: e.clockSec,
      scoreHome: e.scoreHome,
      scoreAway: e.scoreAway,
      lead: e.lead,
      team: e.team,
      playerShort: e.playerShort,
      playerFull: e.playerShort,
      jersey: e.jersey,
      action: e.action,
      subtype: e.subtype,
      success: e.success,
      qualifiers: e.qualifiers ?? "",
      isGarbageTime: e.isGarbageTime,
      isClutch: e.isClutch,
    }));
    if (chunk.length > 0) {
      await db.insert(pbpEvents).values(chunk).onConflictDoNothing();
    }
  }

  // Seed sanctions
  for (const [team, pointsDelta] of Object.entries(SANCIONES_LUB_26_27)) {
    await db
      .insert(teamSanctions)
      .values({ team, pointsDelta, reason: "Quita administrativa FUBB LUB 26/27" })
      .onConflictDoUpdate({
        target: teamSanctions.team,
        set: { pointsDelta, updatedAt: new Date() },
      });
  }

  await db.insert(syncLogs).values({
    source: "csv_seed",
    target: data.dir,
    status: "ok",
    gamesProcessed: data.partidos.length,
    message: `Importados ${data.partidos.length} partidos, ${data.shotChartZonas.length} tiros y ${pbpRows.length} eventos PBP.`,
  });

  return {
    dir: data.dir,
    games: data.partidos.length,
    teamStats: data.equiposPartido.length,
    playerStats: data.boxscoreJugadores.length,
    shots: data.shotChartZonas.length,
    pbpEvents: pbpRows.length,
  };
}
