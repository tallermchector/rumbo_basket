import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  games,
  pbpEvents,
  playerGameStats,
  shots,
  syncLogs,
  teamGameStats,
} from "@/db/schema";
import { sortFechaValue } from "@/lib/analytics/integrity";
import { parseFibaGameJson } from "./parser";

const FIBA_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  Accept: "application/json",
  Referer: "https://www.fubb.org.uy/",
};

export async function fetchFibaGameJson(gameId: string): Promise<unknown> {
  const url = `https://fibalivestats.dcd.shared.geniussports.com/data/${gameId}/data.json`;
  const res = await fetch(url, {
    headers: FIBA_HEADERS,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`FIBA HTTP ${res.status} al obtener partido ${gameId}`);
  }
  return res.json();
}

export async function fetchFibaCompetitionGameIds(
  competitionId = process.env.FIBA_COMPETITION_ID || "48785"
): Promise<string[]> {
  const url = `https://fibalivestats.dcd.shared.geniussports.com/data/competition/${competitionId}.json`;
  const res = await fetch(url, {
    headers: FIBA_HEADERS,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`FIBA HTTP ${res.status} al obtener competición ${competitionId}`);
  }
  const json = (await res.json()) as Record<string, unknown>;
  const ids = new Set<string>();
  const collect = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) collect(item);
      return;
    }
    const obj = node as Record<string, unknown>;
    const candidate = obj.matchId ?? obj.id_partido ?? obj.gameId;
    if (typeof candidate === "string" || typeof candidate === "number") {
      const s = String(candidate).trim();
      if (/^\d{6,8}$/.test(s)) ids.add(s);
    }
    for (const v of Object.values(obj)) {
      if (v && typeof v === "object") collect(v);
    }
  };
  collect(json);
  return [...ids];
}

/**
 * Sincronización 100% idempotente por `game_id` dentro de una transacción PostgreSQL.
 */
export async function syncGameToPostgres(
  gameId: string,
  opts?: { fecha?: string; fase?: string; sede?: string; payloadOverride?: unknown }
) {
  const db = getDb();
  const payload = opts?.payloadOverride ?? (await fetchFibaGameJson(gameId));
  const parsed = parseFibaGameJson(payload, {
    gameId,
    fecha: opts?.fecha,
    fase: opts?.fase,
    sede: opts?.sede,
  });

  await db.transaction(async (tx) => {
    await tx
      .insert(games)
      .values({
        ...parsed.game,
        seasonSortKey: sortFechaValue(parsed.game.fecha),
        rawJson: payload as Record<string, unknown>,
      })
      .onConflictDoUpdate({
        target: games.id,
        set: {
          ...parsed.game,
          seasonSortKey: sortFechaValue(parsed.game.fecha),
          rawJson: payload as Record<string, unknown>,
          syncedAt: new Date(),
        },
      });

    await tx.delete(teamGameStats).where(eq(teamGameStats.gameId, gameId));
    await tx.delete(playerGameStats).where(eq(playerGameStats.gameId, gameId));
    await tx.delete(shots).where(eq(shots.gameId, gameId));
    await tx.delete(pbpEvents).where(eq(pbpEvents.gameId, gameId));

    if (parsed.teamStats.length > 0) {
      await tx.insert(teamGameStats).values(
        parsed.teamStats.map((t) => ({
          ...t,
          fecha: parsed.game.fecha,
        }))
      );
    }
    if (parsed.playerStats.length > 0) {
      await tx.insert(playerGameStats).values(parsed.playerStats);
    }
    if (parsed.shots.length > 0) {
      await tx.insert(shots).values(parsed.shots);
    }
    if (parsed.pbpEvents.length > 0) {
      await tx.insert(pbpEvents).values(parsed.pbpEvents);
    }
  });

  await db.insert(syncLogs).values({
    source: "fiba_game",
    target: gameId,
    status: "ok",
    gamesProcessed: 1,
    message: `${parsed.game.homeTeam} ${parsed.game.homeScore}-${parsed.game.awayScore} ${parsed.game.awayTeam}`,
  });

  return parsed.game;
}
