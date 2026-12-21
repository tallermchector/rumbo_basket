/**
 * Parser puro para feeds JSON de FIBA LiveStats / Genius Sports (data.json).
 * Soporta tanto JSON directo (`{ tm, pbp }`) como wrappers `{ api_responses: [...] }`.
 */

import {
  buildPlayerLookup,
  parseMin,
  resolveFullName,
  safeNum,
  type PlayerLookupEntry,
} from "../analytics/integrity";
import {
  calcAstPct,
  calcDrbPct,
  calcDrtg,
  calcEfgPct,
  calcEff,
  calcFtr,
  calcGamePossessionsEst,
  calcOrbPct,
  calcOrtg,
  calcTovPct,
  calcTsPct,
  calc3PAr,
} from "../analytics/formulas";
import { classifyShotZone } from "../analytics/zones";
import { isClutchTime, isGarbageTime, parseClockSec, sortPbpAscending } from "../analytics/pbp";

interface RawApiWrapper {
  api_responses?: Array<{ url?: string; data?: Record<string, unknown> }>;
}

export function unwrapFibaGamePayload(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== "object") return null;
  const obj = payload as Record<string, unknown>;
  if (obj.tm && typeof obj.tm === "object") {
    return obj;
  }
  const wrapper = obj as RawApiWrapper;
  if (Array.isArray(wrapper.api_responses)) {
    for (const item of wrapper.api_responses) {
      if (item?.data && typeof item.data === "object" && "tm" in item.data) {
        return item.data;
      }
    }
  }
  return null;
}

export interface ParsedFibaGame {
  game: {
    id: string;
    fecha: string;
    fase: string;
    sede: string;
    homeTeam: string;
    homeCode: string;
    homeScore: number;
    awayTeam: string;
    awayCode: string;
    awayScore: number;
    homeCoach: string;
    awayCoach: string;
    q1Home: number;
    q2Home: number;
    q3Home: number;
    q4Home: number;
    otHome: number;
    q1Away: number;
    q2Away: number;
    q3Away: number;
    q4Away: number;
    otAway: number;
    isOt: boolean;
    leadChanges: number;
    ties: number;
    referee1: string;
    referee2: string;
    referee3: string;
    sourceUrl: string;
  };
  teamStats: Array<{
    gameId: string;
    team: string;
    opponent: string;
    isHome: boolean;
    won: boolean;
    pts: number;
    ptsOpp: number;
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
    rebTot: number;
    rebTeam: number;
    ast: number;
    tov: number;
    stl: number;
    blk: number;
    pf: number;
    pfr: number;
    ptsPaint: number;
    ptsOffTov: number;
    ptsSecondChance: number;
    ptsFastbreak: number;
    ptsBench: number;
    maxLead: number;
    maxRun: number;
    minLeading: number;
    estPossessions: number;
    efgPct: number;
    tsPct: number;
    tovPct: number;
    orbPct: number;
    drbPct: number;
    ftr: number;
    p3ar: number;
    astPct: number;
    ortg: number;
    drtg: number;
    netRtg: number;
    eff: number;
  }>;
  playerStats: Array<{
    gameId: string;
    fecha: string;
    team: string;
    playerName: string;
    jersey: string;
    position: string;
    isStarter: boolean;
    minutesRaw: string;
    minutesDec: number;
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
    reb: number;
    ast: number;
    tov: number;
    stl: number;
    blk: number;
    blkRec: number;
    pf: number;
    pfr: number;
    plusMinus: number;
    eff: number;
    efgPct: number;
    tsPct: number;
  }>;
  shots: Array<{
    gameId: string;
    actionNumber: number;
    fecha: string;
    team: string;
    defenderTeam: string;
    playerShort: string;
    playerFull: string;
    jersey: string;
    period: number;
    shotType: string;
    subtype: string;
    made: boolean;
    x: number;
    y: number;
    zone: string;
    distM: number;
    shotPoints: number;
    isAssisted: boolean;
    isGarbageTime: boolean;
  }>;
  pbpEvents: Array<{
    gameId: string;
    actionNumber: number;
    period: number;
    clock: string;
    clockSec: number;
    scoreHome: number;
    scoreAway: number;
    lead: number;
    team: string;
    playerShort: string;
    playerFull: string;
    jersey: string;
    action: string;
    subtype: string;
    success: number;
    qualifiers: string;
    isGarbageTime: boolean;
    isClutch: boolean;
  }>;
}

export function parseFibaGameJson(
  payload: unknown,
  meta: {
    gameId: string;
    fecha?: string;
    fase?: string;
    sede?: string;
    sourceUrl?: string;
  }
): ParsedFibaGame {
  const data = unwrapFibaGamePayload(payload);
  if (!data) {
    throw new Error(`Payload FIBA inválido para partido ${meta.gameId}`);
  }

  const tmMap = data.tm as Record<string, Record<string, unknown>>;
  const t1 = tmMap["1"];
  const t2 = tmMap["2"];
  if (!t1 || !t2) {
    throw new Error(`Faltan nodos tm["1"] o tm["2"] en partido ${meta.gameId}`);
  }

  const homeTeam = String(t1.name ?? "").trim();
  const awayTeam = String(t2.name ?? "").trim();
  const fecha = meta.fecha ?? "";
  const officials = (data.officials ?? {}) as Record<string, { name?: string }>;

  const extractTeamLine = (t: Record<string, unknown>) => ({
    pts: safeNum(t.score),
    fgm: safeNum(t.tot_sFieldGoalsMade),
    fga: safeNum(t.tot_sFieldGoalsAttempted),
    p2m: safeNum(t.tot_sTwoPointersMade),
    p2a: safeNum(t.tot_sTwoPointersAttempted),
    p3m: safeNum(t.tot_sThreePointersMade),
    p3a: safeNum(t.tot_sThreePointersAttempted),
    ftm: safeNum(t.tot_sFreeThrowsMade),
    fta: safeNum(t.tot_sFreeThrowsAttempted),
    orb: safeNum(t.tot_sReboundsOffensive),
    drb: safeNum(t.tot_sReboundsDefensive),
    rebTot: safeNum(t.tot_sReboundsTotal),
    rebTeam: safeNum(t.tot_sReboundsTeam),
    ast: safeNum(t.tot_sAssists),
    tov: safeNum(t.tot_sTurnovers),
    stl: safeNum(t.tot_sSteals),
    blk: safeNum(t.tot_sBlocks),
    pf: safeNum(t.tot_sFoulsPersonal),
    pfr: safeNum(t.tot_sFoulsOn),
  });

  const hLine = extractTeamLine(t1);
  const aLine = extractTeamLine(t2);
  const possEst = calcGamePossessionsEst(hLine, aLine);

  const otHome = safeNum(t1.p5_score);
  const otAway = safeNum(t2.p5_score);

  const game = {
    id: meta.gameId,
    fecha,
    fase: meta.fase ?? "Clasificatorio LUB 26/27",
    sede: meta.sede ?? "",
    homeTeam,
    homeCode: String(t1.code ?? ""),
    homeScore: hLine.pts,
    awayTeam,
    awayCode: String(t2.code ?? ""),
    awayScore: aLine.pts,
    homeCoach: String(t1.coach ?? ""),
    awayCoach: String(t2.coach ?? ""),
    q1Home: safeNum(t1.p1_score),
    q2Home: safeNum(t1.p2_score),
    q3Home: safeNum(t1.p3_score),
    q4Home: safeNum(t1.p4_score),
    otHome,
    q1Away: safeNum(t2.p1_score),
    q2Away: safeNum(t2.p2_score),
    q3Away: safeNum(t2.p3_score),
    q4Away: safeNum(t2.p4_score),
    otAway,
    isOt: otHome > 0 || otAway > 0 || safeNum(data.inOT) > 0,
    leadChanges: safeNum(t1.tot_sLeadChanges ?? data.totallds),
    ties: safeNum(t1.tot_sTimesScoresLevel),
    referee1: String(officials.referee1?.name ?? ""),
    referee2: String(officials.referee2?.name ?? ""),
    referee3: String(officials.referee3?.name ?? ""),
    sourceUrl: meta.sourceUrl ?? `https://www.fubb.org.uy/partido/${meta.gameId}`,
  };

  const makeTeamStat = (
    t: Record<string, unknown>,
    line: typeof hLine,
    oppLine: typeof hLine,
    team: string,
    opponent: string,
    isHome: boolean
  ) => {
    const ortg = calcOrtg(line.pts, possEst);
    const drtg = calcDrtg(oppLine.pts, possEst);
    return {
      gameId: meta.gameId,
      team,
      opponent,
      isHome,
      won: line.pts > oppLine.pts,
      pts: line.pts,
      ptsOpp: oppLine.pts,
      fgm: line.fgm,
      fga: line.fga,
      p2m: line.p2m,
      p2a: line.p2a,
      p3m: line.p3m,
      p3a: line.p3a,
      ftm: line.ftm,
      fta: line.fta,
      orb: line.orb,
      drb: line.drb,
      rebTot: line.rebTot,
      rebTeam: line.rebTeam,
      ast: line.ast,
      tov: line.tov,
      stl: line.stl,
      blk: line.blk,
      pf: line.pf,
      pfr: line.pfr,
      ptsPaint: safeNum(t.tot_sPointsInThePaint),
      ptsOffTov: safeNum(t.tot_sPointsFromTurnovers),
      ptsSecondChance: safeNum(t.tot_sPointsSecondChance),
      ptsFastbreak: safeNum(t.tot_sPointsFastBreak),
      ptsBench: safeNum(t.tot_sBenchPoints),
      maxLead: safeNum(t.tot_sBiggestLead),
      maxRun: safeNum(t.tot_sBiggestScoringRun),
      minLeading: safeNum(t.tot_sTimeLeading),
      estPossessions: possEst,
      efgPct: calcEfgPct(line.fgm, line.p3m, line.fga),
      tsPct: calcTsPct(line.pts, line.fga, line.fta),
      tovPct: calcTovPct(line.tov, line.fga, line.fta),
      orbPct: calcOrbPct(line.orb, oppLine.drb),
      drbPct: calcDrbPct(line.drb, oppLine.orb),
      ftr: calcFtr(line.fta, line.fga),
      p3ar: calc3PAr(line.p3a, line.fga),
      astPct: calcAstPct(line.ast, line.fgm),
      ortg,
      drtg,
      netRtg: ortg - drtg,
      eff: safeNum(
        t.tot_eff_1,
        calcEff({
          pts: line.pts,
          reb: line.rebTot,
          ast: line.ast,
          stl: line.stl,
          blk: line.blk,
          fga: line.fga,
          fgm: line.fgm,
          fta: line.fta,
          ftm: line.ftm,
          tov: line.tov,
        })
      ),
    };
  };

  const teamStats = [
    makeTeamStat(t1, hLine, aLine, homeTeam, awayTeam, true),
    makeTeamStat(t2, aLine, hLine, awayTeam, homeTeam, false),
  ];

  // Player boxscores
  const playerStats: ParsedFibaGame["playerStats"] = [];
  const lookupEntries: PlayerLookupEntry[] = [];
  const collectPlayers = (t: Record<string, unknown>, teamName: string) => {
    const plMap = (t.pl ?? {}) as Record<string, Record<string, unknown>>;
    for (const pl of Object.values(plMap)) {
      const firstName = String(pl.firstName ?? "").trim();
      const familyName = String(pl.familyName ?? "").trim();
      const fullName = `${firstName} ${familyName}`.trim() || String(pl.name ?? "").trim();
      if (!fullName) continue;
      const jersey = String(pl.shirtNumber ?? "").trim();
      const minRaw = String(pl.sMinutes ?? "0:00");
      const fgm = safeNum(pl.sFieldGoalsMade);
      const fga = safeNum(pl.sFieldGoalsAttempted);
      const p2m = safeNum(pl.sTwoPointersMade);
      const p2a = safeNum(pl.sTwoPointersAttempted);
      const p3m = safeNum(pl.sThreePointersMade);
      const p3a = safeNum(pl.sThreePointersAttempted);
      const ftm = safeNum(pl.sFreeThrowsMade);
      const fta = safeNum(pl.sFreeThrowsAttempted);
      const pts = safeNum(pl.sPoints);
      const orb = safeNum(pl.sReboundsOffensive);
      const drb = safeNum(pl.sReboundsDefensive);
      const reb = safeNum(pl.sReboundsTotal, orb + drb);

      lookupEntries.push({ team: teamName, fullName, jersey });
      playerStats.push({
        gameId: meta.gameId,
        fecha,
        team: teamName,
        playerName: fullName,
        jersey,
        position: String(pl.playingPosition ?? ""),
        isStarter: safeNum(pl.starter) === 1,
        minutesRaw: minRaw,
        minutesDec: parseMin(minRaw),
        pts,
        fgm,
        fga,
        p2m,
        p2a,
        p3m,
        p3a,
        ftm,
        fta,
        orb,
        drb,
        reb,
        ast: safeNum(pl.sAssists),
        tov: safeNum(pl.sTurnovers),
        stl: safeNum(pl.sSteals),
        blk: safeNum(pl.sBlocks),
        blkRec: safeNum(pl.sBlocksReceived),
        pf: safeNum(pl.sFoulsPersonal),
        pfr: safeNum(pl.sFoulsOn),
        plusMinus: safeNum(pl.sPlusMinusPoints),
        eff: safeNum(pl.eff_1),
        efgPct: calcEfgPct(fgm, p3m, fga),
        tsPct: calcTsPct(pts, fga, fta),
      });
    }
  };

  collectPlayers(t1, homeTeam);
  collectPlayers(t2, awayTeam);
  const lookup = buildPlayerLookup(lookupEntries);

  // PBP (data.pbp arrives in REVERSE order -> sort ascending by actionNumber!)
  const rawPbp = Array.isArray(data.pbp) ? (data.pbp as Array<Record<string, unknown>>) : [];
  const sortedPbp = sortPbpAscending<Record<string, unknown> & { actionNumber: number }>(
    rawPbp.map((e) => ({
      ...e,
      actionNumber: safeNum(e.actionNumber),
    }))
  );

  const pbpEvents: ParsedFibaGame["pbpEvents"] = sortedPbp.map((e) => {
    const tno = safeNum(e.tno);
    const team = tno === 1 ? homeTeam : tno === 2 ? awayTeam : "";
    const playerShort = String(e.player ?? "").trim();
    const jersey = String(e.shirtNumber ?? "").trim();
    const period = safeNum(e.period, 1);
    const clock = String(e.gt ?? "00:00");
    const clockSec = parseClockSec(clock);
    const lead = safeNum(e.lead);
    const quals = Array.isArray(e.qualifier) ? (e.qualifier as string[]).join(",") : "";
    return {
      gameId: meta.gameId,
      actionNumber: e.actionNumber,
      period,
      clock,
      clockSec,
      scoreHome: safeNum(e.s1),
      scoreAway: safeNum(e.s2),
      lead,
      team,
      playerShort,
      playerFull: team ? resolveFullName(team, playerShort, jersey, lookup) : "",
      jersey,
      action: String(e.actionType ?? ""),
      subtype: String(e.subType ?? ""),
      success: safeNum(e.success),
      qualifiers: quals,
      isGarbageTime: isGarbageTime(period, lead),
      isClutch: isClutchTime(period, clockSec, lead),
    };
  });

  // Identify assisted & garbage-time actionNumbers from ascending PBP
  const assistedActions = new Set<number>();
  const gtActions = new Set<number>();
  for (let i = 0; i < pbpEvents.length; i++) {
    const ev = pbpEvents[i];
    if (ev.isGarbageTime) gtActions.add(ev.actionNumber);
    const next = pbpEvents[i + 1];
    if (
      (ev.action === "2pt" || ev.action === "3pt") &&
      ev.success === 1 &&
      next &&
      next.action === "assist" &&
      next.team === ev.team
    ) {
      assistedActions.add(ev.actionNumber);
    }
  }

  // Shots
  const shots: ParsedFibaGame["shots"] = [];
  const collectShots = (t: Record<string, unknown>, teamName: string, defenderTeam: string) => {
    const rawShots = Array.isArray(t.shot) ? (t.shot as Array<Record<string, unknown>>) : [];
    for (const s of rawShots) {
      const actionNumber = safeNum(s.actionNumber);
      const x = safeNum(s.x);
      const y = safeNum(s.y);
      const shotType = String(s.actionType ?? "2pt");
      const cls = classifyShotZone(x, y, shotType);
      const playerShort = String(s.player ?? "").trim();
      const jersey = String(s.shirtNumber ?? "").trim();
      shots.push({
        gameId: meta.gameId,
        actionNumber,
        fecha,
        team: teamName,
        defenderTeam,
        playerShort,
        playerFull: resolveFullName(teamName, playerShort, jersey, lookup),
        jersey,
        period: safeNum(s.per, 1),
        shotType,
        subtype: String(s.subType ?? ""),
        made: safeNum(s.r) === 1,
        x,
        y,
        zone: cls.zone,
        distM: cls.distM,
        shotPoints: cls.points,
        isAssisted: assistedActions.has(actionNumber),
        isGarbageTime: gtActions.has(actionNumber),
      });
    }
  };

  collectShots(t1, homeTeam, awayTeam);
  collectShots(t2, awayTeam, homeTeam);

  return { game, teamStats, playerStats, shots, pbpEvents };
}
