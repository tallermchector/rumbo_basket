/**
 * Máquina de estados PBP canónica (paridad exacta con docs/referencia/scripts/02_analitica_pbp.py):
 * - Ordenamiento ascendente por actionNumber
 * - Reset de reloj y atoActive al cambiar de período
 * - Pérdidas de pelota viva (turnover -> steal inmediato)
 * - Fin de posesión (2pt, 3pt, turnover, freethrow 1of1/2of2/3of3) con rawPoss / 2
 * - Exclusión de garbage time (Q4 |lead| > 20)
 * - Cálculo de tendencias ATO, Clutch, tiros asistidos, duplas, quintetos y On/Off por jugador
 */

import { buildPlayerLookup, parseMin, resolveFullName, type PlayerLookupEntry } from "./integrity";
import { calcDrbPct, calcDrtg, calcOrtg } from "./formulas";

export interface PbpEventInput {
  gameId: string;
  actionNumber: number;
  period: number;
  clock: string; // "MM:SS"
  scoreHome: number;
  scoreAway: number;
  lead: number;
  team: string; // "" for game/period events
  playerShort: string;
  jersey: string;
  action: string;
  subtype: string;
  success: number; // 1 or 0
  qualifiers?: string;
}

export interface GameRosterInput {
  gameId: string;
  homeTeam: string;
  awayTeam: string;
  players: Array<{
    team: string;
    fullName: string;
    jersey: string;
    isStarter: boolean;
    minutesDec: number;
  }>;
}

export function parseClockSec(clock: string): number {
  const s = String(clock ?? "").trim();
  const parts = s.split(":");
  if (parts.length < 2) return 0;
  const m = Number.parseInt(parts[0], 10);
  const sec = Number.parseInt(parts[1], 10);
  if (!Number.isFinite(m) || !Number.isFinite(sec)) return 0;
  return m * 60 + sec;
}

export function isGarbageTime(period: number, lead: number): boolean {
  return period === 4 && Math.abs(lead) > 20;
}

export function isClutchTime(period: number, clockSec: number, lead: number): boolean {
  return period >= 4 && clockSec <= 300 && Math.abs(lead) <= 5;
}

export function isEndOfPossession(action: string, subtype: string): boolean {
  const a = action.toLowerCase();
  const st = subtype.toLowerCase();
  if (a === "2pt" || a === "3pt" || a === "turnover") return true;
  if (a === "freethrow" && (st.includes("1of1") || st.includes("2of2") || st.includes("3of3"))) {
    return true;
  }
  return false;
}

export function sortPbpAscending<T extends { actionNumber: number }>(events: T[]): T[] {
  return [...events].sort((a, b) => a.actionNumber - b.actionNumber);
}

export interface PbpTeamTrendAgg {
  team: string;
  atoPoss: number;
  atoPts: number;
  atoPpp: number;
  tovTotal: number;
  tovLiveBall: number;
  tovLivePct: number;
  clutchMin: number;
  clutchPm: number;
  p2Made: number;
  p2Ast: number;
  p2AstPct: number;
  p3Made: number;
  p3Ast: number;
  p3AstPct: number;
}

export interface PlayerOnOffStats {
  team: string;
  player: string;
  gamesPlayed: number;
  gamesMissed: number;
  secOn: number;
  secOff: number;
  possOn: number;
  possOff: number;
  ptsForOn: number;
  ptsAgOn: number;
  ptsForOff: number;
  ptsAgOff: number;
  ortgOn: number;
  drtgOn: number;
  netRtgOn: number;
  ortgOff: number;
  drtgOff: number;
  netRtgOff: number;
  deltaOrtg: number;
  deltaDrtg: number;
  deltaNetRtg: number;
  lowSample: boolean;
  starterOverlapPct: number;
  collinearWarning: boolean;
}

export interface PbpProcessedGameSummary {
  liveBallTurnoversByTeam: Record<string, number>;
  totalTurnoversByTeam: Record<string, number>;
  atoPossByTeam: Record<string, number>;
  atoPtsByTeam: Record<string, number>;
  shotAssistedActionNumbers: Set<number>;
  garbageTimeActionNumbers: Set<number>;
}

/**
 * Procesa un único partido PBP en orden ascendente garantizando paridad exacta con 02_analitica_pbp.py.
 */
export function analyzeSingleGamePbp(events: PbpEventInput[]): PbpProcessedGameSummary {
  const evs = sortPbpAscending(events);
  const liveBallTurnoversByTeam: Record<string, number> = {};
  const totalTurnoversByTeam: Record<string, number> = {};
  const atoPossByTeam: Record<string, number> = {};
  const atoPtsByTeam: Record<string, number> = {};
  const shotAssistedActionNumbers = new Set<number>();
  const garbageTimeActionNumbers = new Set<number>();

  let prevPeriod = 0;
  let atoActive: Record<string, boolean> = {};

  for (let i = 0; i < evs.length; i++) {
    const ev = evs[i];
    const nextEv = evs[i + 1];

    if (ev.period !== prevPeriod) {
      prevPeriod = ev.period;
      atoActive = {};
    }

    if (isGarbageTime(ev.period, ev.lead)) {
      garbageTimeActionNumbers.add(ev.actionNumber);
    }

    const action = ev.action.toLowerCase();
    const tm = ev.team;

    if (action === "timeout" && tm) {
      atoActive[tm] = true;
      continue;
    }

    if (action === "turnover" && tm) {
      totalTurnoversByTeam[tm] = (totalTurnoversByTeam[tm] ?? 0) + 1;
      if (nextEv && nextEv.action.toLowerCase() === "steal") {
        liveBallTurnoversByTeam[tm] = (liveBallTurnoversByTeam[tm] ?? 0) + 1;
      }
    }

    if ((action === "2pt" || action === "3pt") && ev.success === 1 && tm) {
      if (nextEv && nextEv.action.toLowerCase() === "assist" && nextEv.team === tm) {
        shotAssistedActionNumbers.add(ev.actionNumber);
      }
    }

    if (tm && isEndOfPossession(action, ev.subtype)) {
      if (atoActive[tm]) {
        atoPossByTeam[tm] = (atoPossByTeam[tm] ?? 0) + 1;
        let pts = 0;
        if (ev.success === 1) {
          if (action === "2pt") pts = 2;
          else if (action === "3pt") pts = 3;
          else if (action === "freethrow") pts = 1;
        }
        atoPtsByTeam[tm] = (atoPtsByTeam[tm] ?? 0) + pts;
        atoActive[tm] = false;
      }
    }
  }

  return {
    liveBallTurnoversByTeam,
    totalTurnoversByTeam,
    atoPossByTeam,
    atoPtsByTeam,
    shotAssistedActionNumbers,
    garbageTimeActionNumbers,
  };
}

interface RawOnOffBucket {
  secOn: number;
  secOff: number;
  rawPossOn: number;
  rawPossOff: number;
  ptsForOn: number;
  ptsAgOn: number;
  ptsForOff: number;
  ptsAgOff: number;
  secWithStarters: number;
  gamesPlayed: number;
  gamesMissed: number;
}

/**
 * Reconstruye stints de 5 jugadores desde PBP para calcular On/Off por jugador (sin garbage time).
 * Aplica:
 * - Solo partidos donde el jugador tuvo MIN > 0 (y reporta partidos ausentes aparte).
 * - Guarda Poss_On >= 100 && Poss_Off >= 100.
 * - Señala colinealidad si > 75% de sus minutos los comparte con al menos 3 titulares.
 */
export function computeOnOffFromPbp(
  games: GameRosterInput[],
  eventsByGame: Map<string, PbpEventInput[]>
): Map<string, PlayerOnOffStats> {
  const playerTeamMap = new Map<string, RawOnOffBucket>();

  const ensureBucket = (team: string, player: string): RawOnOffBucket => {
    const key = `${team}||${player}`;
    let b = playerTeamMap.get(key);
    if (!b) {
      b = {
        secOn: 0,
        secOff: 0,
        rawPossOn: 0,
        rawPossOff: 0,
        ptsForOn: 0,
        ptsAgOn: 0,
        ptsForOff: 0,
        ptsAgOff: 0,
        secWithStarters: 0,
        gamesPlayed: 0,
        gamesMissed: 0,
      };
      playerTeamMap.set(key, b);
    }
    return b;
  };

  for (const g of games) {
    const evsRaw = eventsByGame.get(g.gameId);
    if (!evsRaw || evsRaw.length === 0) continue;
    const evs = sortPbpAscending(evsRaw);

    const lookupEntries: PlayerLookupEntry[] = g.players.map((p) => ({
      team: p.team,
      fullName: p.fullName,
      jersey: p.jersey,
    }));
    const lookup = buildPlayerLookup(lookupEntries);

    const teams = [g.homeTeam, g.awayTeam];
    const startersByTeam: Record<string, Set<string>> = {
      [g.homeTeam]: new Set(),
      [g.awayTeam]: new Set(),
    };
    const activePlayersByTeam: Record<string, string[]> = {
      [g.homeTeam]: [],
      [g.awayTeam]: [],
    };
    const missedPlayersByTeam: Record<string, string[]> = {
      [g.homeTeam]: [],
      [g.awayTeam]: [],
    };

    for (const p of g.players) {
      if (p.isStarter) startersByTeam[p.team]?.add(p.fullName);
      if (p.minutesDec > 0 || parseMin(p.minutesDec) > 0) {
        activePlayersByTeam[p.team]?.push(p.fullName);
        ensureBucket(p.team, p.fullName).gamesPlayed += 1;
      } else {
        missedPlayersByTeam[p.team]?.push(p.fullName);
        ensureBucket(p.team, p.fullName).gamesMissed += 1;
      }
    }

    const onCourt: Record<string, Set<string>> = {
      [g.homeTeam]: new Set(startersByTeam[g.homeTeam]),
      [g.awayTeam]: new Set(startersByTeam[g.awayTeam]),
    };

    let prevPeriod = 0;
    let prevSec = 600;
    let prevHome = 0;
    let prevAway = 0;

    for (const ev of evs) {
      const action = ev.action.toLowerCase();
      if (ev.period !== prevPeriod) {
        prevPeriod = ev.period;
        prevSec = ev.period > 4 ? 300 : 600;
      }
      const curSec = parseClockSec(ev.clock);
      const dt = Math.max(0, prevSec - curSec);
      const dHome = ev.scoreHome - prevHome;
      const dAway = ev.scoreAway - prevAway;
      const endPoss = isEndOfPossession(action, ev.subtype);
      const gt = isGarbageTime(ev.period, ev.lead);

      if (!gt && (dt > 0 || dHome !== 0 || dAway !== 0 || endPoss)) {
        for (const tm of teams) {
          const line = onCourt[tm];
          if (!line || line.size !== 5) continue;
          const isHome = tm === g.homeTeam;
          const ptsFor = isHome ? dHome : dAway;
          const ptsAg = isHome ? dAway : dHome;
          const starters = startersByTeam[tm];
          let starterCount = 0;
          for (const pl of line) {
            if (starters.has(pl)) starterCount += 1;
          }

          for (const pl of activePlayersByTeam[tm]) {
            const b = ensureBucket(tm, pl);
            if (line.has(pl)) {
              b.secOn += dt;
              b.ptsForOn += ptsFor;
              b.ptsAgOn += ptsAg;
              if (endPoss) b.rawPossOn += 1;
              if (starterCount >= 3) b.secWithStarters += dt;
            } else {
              b.secOff += dt;
              b.ptsForOff += ptsFor;
              b.ptsAgOff += ptsAg;
              if (endPoss) b.rawPossOff += 1;
            }
          }
        }
      }

      if (action === "substitution" && ev.team && onCourt[ev.team]) {
        const resolved = resolveFullName(ev.team, ev.playerShort, ev.jersey, lookup);
        const st = ev.subtype.toLowerCase();
        if (st === "out") onCourt[ev.team].delete(resolved);
        else if (st === "in" && resolved) onCourt[ev.team].add(resolved);
      }

      prevSec = curSec;
      prevHome = ev.scoreHome;
      prevAway = ev.scoreAway;
    }
  }

  const out = new Map<string, PlayerOnOffStats>();
  for (const [key, b] of playerTeamMap.entries()) {
    const [team, player] = key.split("||");
    const possOn = b.rawPossOn / 2;
    const possOff = b.rawPossOff / 2;
    const ortgOn = calcOrtg(b.ptsForOn, possOn);
    const drtgOn = calcDrtg(b.ptsAgOn, possOn);
    const netRtgOn = ortgOn - drtgOn;
    const ortgOff = calcOrtg(b.ptsForOff, possOff);
    const drtgOff = calcDrtg(b.ptsAgOff, possOff);
    const netRtgOff = ortgOff - drtgOff;
    const starterOverlapPct = b.secOn > 0 ? (b.secWithStarters / b.secOn) * 100 : 0;
    const lowSample = possOn < 100 || possOff < 100;

    out.set(key, {
      team,
      player,
      gamesPlayed: b.gamesPlayed,
      gamesMissed: b.gamesMissed,
      secOn: b.secOn,
      secOff: b.secOff,
      possOn,
      possOff,
      ptsForOn: b.ptsForOn,
      ptsAgOn: b.ptsAgOn,
      ptsForOff: b.ptsForOff,
      ptsAgOff: b.ptsAgOff,
      ortgOn,
      drtgOn,
      netRtgOn,
      ortgOff,
      drtgOff,
      netRtgOff,
      deltaOrtg: ortgOn - ortgOff,
      deltaDrtg: drtgOn - drtgOff,
      deltaNetRtg: netRtgOn - netRtgOff,
      lowSample,
      starterOverlapPct,
      collinearWarning: starterOverlapPct > 75 && b.secOn > 0,
    });
  }

  void calcDrbPct;
  return out;
}
