import { sql } from "drizzle-orm";
import {
  pgTable,
  pgPolicy,
  text,
  integer,
  bigint,
  doublePrecision,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

export const games = pgTable(
  "games",
  {
    id: text("id").primaryKey(),
    fecha: text("fecha").notNull(),
    seasonSortKey: integer("season_sort_key").notNull(),
    fase: text("fase").notNull().default("Clasificatorio LUB 26/27"),
    sede: text("sede").notNull().default(""),
    homeTeam: text("home_team").notNull(),
    homeCode: text("home_code").notNull().default(""),
    homeScore: integer("home_score").notNull().default(0),
    awayTeam: text("away_team").notNull(),
    awayCode: text("away_code").notNull().default(""),
    awayScore: integer("away_score").notNull().default(0),
    homeCoach: text("home_coach").notNull().default(""),
    awayCoach: text("away_coach").notNull().default(""),
    q1Home: integer("q1_home").notNull().default(0),
    q2Home: integer("q2_home").notNull().default(0),
    q3Home: integer("q3_home").notNull().default(0),
    q4Home: integer("q4_home").notNull().default(0),
    otHome: integer("ot_home").notNull().default(0),
    q1Away: integer("q1_away").notNull().default(0),
    q2Away: integer("q2_away").notNull().default(0),
    q3Away: integer("q3_away").notNull().default(0),
    q4Away: integer("q4_away").notNull().default(0),
    otAway: integer("ot_away").notNull().default(0),
    isOt: boolean("is_ot").notNull().default(false),
    leadChanges: integer("lead_changes").notNull().default(0),
    ties: integer("ties").notNull().default(0),
    referee1: text("referee_1").notNull().default(""),
    referee2: text("referee_2").notNull().default(""),
    referee3: text("referee_3").notNull().default(""),
    sourceUrl: text("source_url").notNull().default(""),
    rawJson: jsonb("raw_json"),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("games_season_sort_idx").on(t.seasonSortKey),
    pgPolicy("games_public_read", {
      for: "select",
      to: ["anon", "authenticated"],
      using: sql`true`,
    }),
  ]
).enableRLS();

export const teamGameStats = pgTable(
  "team_game_stats",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    fecha: text("fecha").notNull(),
    team: text("team").notNull(),
    opponent: text("opponent").notNull(),
    isHome: boolean("is_home").notNull(),
    won: boolean("won").notNull(),
    pts: integer("pts").notNull(),
    ptsOpp: integer("pts_opp").notNull(),
    fgm: integer("fgm").notNull(),
    fga: integer("fga").notNull(),
    p2m: integer("p2m").notNull(),
    p2a: integer("p2a").notNull(),
    p3m: integer("p3m").notNull(),
    p3a: integer("p3a").notNull(),
    ftm: integer("ftm").notNull(),
    fta: integer("fta").notNull(),
    orb: integer("orb").notNull(),
    drb: integer("drb").notNull(),
    rebTot: integer("reb_tot").notNull(),
    rebTeam: integer("reb_team").notNull().default(0),
    ast: integer("ast").notNull(),
    tov: integer("tov").notNull(),
    stl: integer("stl").notNull(),
    blk: integer("blk").notNull(),
    pf: integer("pf").notNull(),
    pfr: integer("pfr").notNull(),
    ptsPaint: integer("pts_paint").notNull().default(0),
    ptsOffTov: integer("pts_off_tov").notNull().default(0),
    ptsSecondChance: integer("pts_second_chance").notNull().default(0),
    ptsFastbreak: integer("pts_fastbreak").notNull().default(0),
    ptsBench: integer("pts_bench").notNull().default(0),
    maxLead: integer("max_lead").notNull().default(0),
    maxRun: integer("max_run").notNull().default(0),
    minLeading: doublePrecision("min_leading").notNull().default(0),
    estPossessions: doublePrecision("est_possessions").notNull(),
    efgPct: doublePrecision("efg_pct").notNull(),
    tsPct: doublePrecision("ts_pct").notNull(),
    tovPct: doublePrecision("tov_pct").notNull(),
    orbPct: doublePrecision("orb_pct").notNull(),
    drbPct: doublePrecision("drb_pct").notNull(),
    ftr: doublePrecision("ftr").notNull(),
    p3ar: doublePrecision("p3ar").notNull(),
    astPct: doublePrecision("ast_pct").notNull(),
    ortg: doublePrecision("ortg").notNull(),
    drtg: doublePrecision("drtg").notNull(),
    netRtg: doublePrecision("net_rtg").notNull(),
    eff: doublePrecision("eff").notNull(),
  },
  (t) => [
    uniqueIndex("team_game_stats_game_team_idx").on(t.gameId, t.team),
    index("team_game_stats_team_idx").on(t.team),
    pgPolicy("team_game_stats_public_read", {
      for: "select",
      to: ["anon", "authenticated"],
      using: sql`true`,
    }),
  ]
).enableRLS();

export const playerGameStats = pgTable(
  "player_game_stats",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    fecha: text("fecha").notNull(),
    team: text("team").notNull(),
    playerName: text("player_name").notNull(),
    jersey: text("jersey").notNull().default(""),
    position: text("position").notNull().default(""),
    isStarter: boolean("is_starter").notNull().default(false),
    minutesRaw: text("minutes_raw").notNull().default("0:00"),
    minutesDec: doublePrecision("minutes_dec").notNull().default(0),
    pts: integer("pts").notNull(),
    fgm: integer("fgm").notNull(),
    fga: integer("fga").notNull(),
    p2m: integer("p2m").notNull(),
    p2a: integer("p2a").notNull(),
    p3m: integer("p3m").notNull(),
    p3a: integer("p3a").notNull(),
    ftm: integer("ftm").notNull(),
    fta: integer("fta").notNull(),
    orb: integer("orb").notNull(),
    drb: integer("drb").notNull(),
    reb: integer("reb").notNull(),
    ast: integer("ast").notNull(),
    tov: integer("tov").notNull(),
    stl: integer("stl").notNull(),
    blk: integer("blk").notNull(),
    blkRec: integer("blk_rec").notNull().default(0),
    pf: integer("pf").notNull(),
    pfr: integer("pfr").notNull(),
    plusMinus: integer("plus_minus").notNull().default(0),
    eff: doublePrecision("eff").notNull(),
    efgPct: doublePrecision("efg_pct").notNull(),
    tsPct: doublePrecision("ts_pct").notNull(),
  },
  (t) => [
    uniqueIndex("player_game_stats_unique_idx").on(t.gameId, t.team, t.playerName),
    index("player_game_stats_team_player_idx").on(t.team, t.playerName),
    pgPolicy("player_game_stats_public_read", {
      for: "select",
      to: ["anon", "authenticated"],
      using: sql`true`,
    }),
  ]
).enableRLS();

export const shots = pgTable(
  "shots",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    actionNumber: integer("action_number").notNull(),
    fecha: text("fecha").notNull(),
    team: text("team").notNull(),
    defenderTeam: text("defender_team").notNull().default(""),
    playerShort: text("player_short").notNull(),
    playerFull: text("player_full").notNull(),
    jersey: text("jersey").notNull().default(""),
    period: integer("period").notNull(),
    shotType: text("shot_type").notNull(),
    subtype: text("subtype").notNull().default(""),
    made: boolean("made").notNull(),
    x: doublePrecision("x").notNull(),
    y: doublePrecision("y").notNull(),
    zone: text("zone").notNull(),
    distM: doublePrecision("dist_m").notNull(),
    shotPoints: integer("shot_points").notNull(),
    isAssisted: boolean("is_assisted").notNull().default(false),
    isGarbageTime: boolean("is_garbage_time").notNull().default(false),
  },
  (t) => [
    uniqueIndex("shots_game_action_idx").on(t.gameId, t.actionNumber, t.team),
    index("shots_team_zone_idx").on(t.team, t.zone),
    index("shots_defender_zone_idx").on(t.defenderTeam, t.zone),
    index("shots_player_idx").on(t.team, t.playerFull),
    check("shots_shot_type_check", sql`${t.shotType} in ('2pt', '3pt')`),
    check("shots_shot_points_check", sql`${t.shotPoints} in (0, 2, 3)`),
    pgPolicy("shots_public_read", {
      for: "select",
      to: ["anon", "authenticated"],
      using: sql`true`,
    }),
  ]
).enableRLS();

export const pbpEvents = pgTable(
  "pbp_events",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    actionNumber: integer("action_number").notNull(),
    period: integer("period").notNull(),
    clock: text("clock").notNull(),
    clockSec: integer("clock_sec").notNull(),
    scoreHome: integer("score_home").notNull(),
    scoreAway: integer("score_away").notNull(),
    lead: integer("lead").notNull(),
    team: text("team").notNull().default(""),
    playerShort: text("player_short").notNull().default(""),
    playerFull: text("player_full").notNull().default(""),
    jersey: text("jersey").notNull().default(""),
    action: text("action").notNull(),
    subtype: text("subtype").notNull().default(""),
    success: integer("success").notNull().default(0),
    qualifiers: text("qualifiers").notNull().default(""),
    isGarbageTime: boolean("is_garbage_time").notNull().default(false),
    isClutch: boolean("is_clutch").notNull().default(false),
  },
  (t) => [
    uniqueIndex("pbp_events_game_action_idx").on(t.gameId, t.actionNumber),
    index("pbp_events_game_period_idx").on(t.gameId, t.period),
    pgPolicy("pbp_events_public_read", {
      for: "select",
      to: ["anon", "authenticated"],
      using: sql`true`,
    }),
  ]
).enableRLS();

export const teamSanctions = pgTable(
  "team_sanctions",
  {
    team: text("team").primaryKey(),
    pointsDelta: integer("points_delta").notNull(),
    reason: text("reason").notNull().default("Sanción administrativa FUBB LUB 26/27"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  () => [
    pgPolicy("team_sanctions_public_read", {
      for: "select",
      to: ["anon", "authenticated"],
      using: sql`true`,
    }),
  ]
).enableRLS();

export const syncLogs = pgTable(
  "sync_logs",
  {
    id: bigint("id", { mode: "number" }).generatedAlwaysAsIdentity().primaryKey(),
    source: text("source").notNull(), // "fiba_game" | "fiba_competition" | "csv_seed"
    target: text("target").notNull().default(""),
    status: text("status").notNull(), // "ok" | "error"
    gamesProcessed: integer("games_processed").notNull().default(0),
    message: text("message").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("sync_logs_created_at_idx").on(t.createdAt),
    check("sync_logs_source_check", sql`${t.source} in ('fiba_game', 'fiba_competition', 'csv_seed')`),
    check("sync_logs_status_check", sql`${t.status} in ('ok', 'error')`),
  ]
).enableRLS();
