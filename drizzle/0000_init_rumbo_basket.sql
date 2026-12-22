CREATE TABLE "games" (
	"id" text PRIMARY KEY NOT NULL,
	"fecha" text NOT NULL,
	"season_sort_key" integer NOT NULL,
	"fase" text DEFAULT 'Clasificatorio LUB 26/27' NOT NULL,
	"sede" text DEFAULT '' NOT NULL,
	"home_team" text NOT NULL,
	"home_code" text DEFAULT '' NOT NULL,
	"home_score" integer DEFAULT 0 NOT NULL,
	"away_team" text NOT NULL,
	"away_code" text DEFAULT '' NOT NULL,
	"away_score" integer DEFAULT 0 NOT NULL,
	"home_coach" text DEFAULT '' NOT NULL,
	"away_coach" text DEFAULT '' NOT NULL,
	"q1_home" integer DEFAULT 0 NOT NULL,
	"q2_home" integer DEFAULT 0 NOT NULL,
	"q3_home" integer DEFAULT 0 NOT NULL,
	"q4_home" integer DEFAULT 0 NOT NULL,
	"ot_home" integer DEFAULT 0 NOT NULL,
	"q1_away" integer DEFAULT 0 NOT NULL,
	"q2_away" integer DEFAULT 0 NOT NULL,
	"q3_away" integer DEFAULT 0 NOT NULL,
	"q4_away" integer DEFAULT 0 NOT NULL,
	"ot_away" integer DEFAULT 0 NOT NULL,
	"is_ot" boolean DEFAULT false NOT NULL,
	"lead_changes" integer DEFAULT 0 NOT NULL,
	"ties" integer DEFAULT 0 NOT NULL,
	"referee_1" text DEFAULT '' NOT NULL,
	"referee_2" text DEFAULT '' NOT NULL,
	"referee_3" text DEFAULT '' NOT NULL,
	"source_url" text DEFAULT '' NOT NULL,
	"raw_json" jsonb,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "games" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "pbp_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pbp_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"game_id" text NOT NULL,
	"action_number" integer NOT NULL,
	"period" integer NOT NULL,
	"clock" text NOT NULL,
	"clock_sec" integer NOT NULL,
	"score_home" integer NOT NULL,
	"score_away" integer NOT NULL,
	"lead" integer NOT NULL,
	"team" text DEFAULT '' NOT NULL,
	"player_short" text DEFAULT '' NOT NULL,
	"player_full" text DEFAULT '' NOT NULL,
	"jersey" text DEFAULT '' NOT NULL,
	"action" text NOT NULL,
	"subtype" text DEFAULT '' NOT NULL,
	"success" integer DEFAULT 0 NOT NULL,
	"qualifiers" text DEFAULT '' NOT NULL,
	"is_garbage_time" boolean DEFAULT false NOT NULL,
	"is_clutch" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pbp_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "player_game_stats" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "player_game_stats_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"game_id" text NOT NULL,
	"fecha" text NOT NULL,
	"team" text NOT NULL,
	"player_name" text NOT NULL,
	"jersey" text DEFAULT '' NOT NULL,
	"position" text DEFAULT '' NOT NULL,
	"is_starter" boolean DEFAULT false NOT NULL,
	"minutes_raw" text DEFAULT '0:00' NOT NULL,
	"minutes_dec" double precision DEFAULT 0 NOT NULL,
	"pts" integer NOT NULL,
	"fgm" integer NOT NULL,
	"fga" integer NOT NULL,
	"p2m" integer NOT NULL,
	"p2a" integer NOT NULL,
	"p3m" integer NOT NULL,
	"p3a" integer NOT NULL,
	"ftm" integer NOT NULL,
	"fta" integer NOT NULL,
	"orb" integer NOT NULL,
	"drb" integer NOT NULL,
	"reb" integer NOT NULL,
	"ast" integer NOT NULL,
	"tov" integer NOT NULL,
	"stl" integer NOT NULL,
	"blk" integer NOT NULL,
	"blk_rec" integer DEFAULT 0 NOT NULL,
	"pf" integer NOT NULL,
	"pfr" integer NOT NULL,
	"plus_minus" integer DEFAULT 0 NOT NULL,
	"eff" double precision NOT NULL,
	"efg_pct" double precision NOT NULL,
	"ts_pct" double precision NOT NULL
);
--> statement-breakpoint
ALTER TABLE "player_game_stats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "shots" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "shots_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"game_id" text NOT NULL,
	"action_number" integer NOT NULL,
	"fecha" text NOT NULL,
	"team" text NOT NULL,
	"defender_team" text DEFAULT '' NOT NULL,
	"player_short" text NOT NULL,
	"player_full" text NOT NULL,
	"jersey" text DEFAULT '' NOT NULL,
	"period" integer NOT NULL,
	"shot_type" text NOT NULL,
	"subtype" text DEFAULT '' NOT NULL,
	"made" boolean NOT NULL,
	"x" double precision NOT NULL,
	"y" double precision NOT NULL,
	"zone" text NOT NULL,
	"dist_m" double precision NOT NULL,
	"shot_points" integer NOT NULL,
	"is_assisted" boolean DEFAULT false NOT NULL,
	"is_garbage_time" boolean DEFAULT false NOT NULL,
	CONSTRAINT "shots_shot_type_check" CHECK ("shots"."shot_type" in ('2pt', '3pt')),
	CONSTRAINT "shots_shot_points_check" CHECK ("shots"."shot_points" in (0, 2, 3))
);
--> statement-breakpoint
ALTER TABLE "shots" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sync_logs" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sync_logs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"source" text NOT NULL,
	"target" text DEFAULT '' NOT NULL,
	"status" text NOT NULL,
	"games_processed" integer DEFAULT 0 NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sync_logs_source_check" CHECK ("sync_logs"."source" in ('fiba_game', 'fiba_competition', 'csv_seed')),
	CONSTRAINT "sync_logs_status_check" CHECK ("sync_logs"."status" in ('ok', 'error'))
);
--> statement-breakpoint
ALTER TABLE "sync_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "team_game_stats" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "team_game_stats_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"game_id" text NOT NULL,
	"fecha" text NOT NULL,
	"team" text NOT NULL,
	"opponent" text NOT NULL,
	"is_home" boolean NOT NULL,
	"won" boolean NOT NULL,
	"pts" integer NOT NULL,
	"pts_opp" integer NOT NULL,
	"fgm" integer NOT NULL,
	"fga" integer NOT NULL,
	"p2m" integer NOT NULL,
	"p2a" integer NOT NULL,
	"p3m" integer NOT NULL,
	"p3a" integer NOT NULL,
	"ftm" integer NOT NULL,
	"fta" integer NOT NULL,
	"orb" integer NOT NULL,
	"drb" integer NOT NULL,
	"reb_tot" integer NOT NULL,
	"reb_team" integer DEFAULT 0 NOT NULL,
	"ast" integer NOT NULL,
	"tov" integer NOT NULL,
	"stl" integer NOT NULL,
	"blk" integer NOT NULL,
	"pf" integer NOT NULL,
	"pfr" integer NOT NULL,
	"pts_paint" integer DEFAULT 0 NOT NULL,
	"pts_off_tov" integer DEFAULT 0 NOT NULL,
	"pts_second_chance" integer DEFAULT 0 NOT NULL,
	"pts_fastbreak" integer DEFAULT 0 NOT NULL,
	"pts_bench" integer DEFAULT 0 NOT NULL,
	"max_lead" integer DEFAULT 0 NOT NULL,
	"max_run" integer DEFAULT 0 NOT NULL,
	"min_leading" double precision DEFAULT 0 NOT NULL,
	"est_possessions" double precision NOT NULL,
	"efg_pct" double precision NOT NULL,
	"ts_pct" double precision NOT NULL,
	"tov_pct" double precision NOT NULL,
	"orb_pct" double precision NOT NULL,
	"drb_pct" double precision NOT NULL,
	"ftr" double precision NOT NULL,
	"p3ar" double precision NOT NULL,
	"ast_pct" double precision NOT NULL,
	"ortg" double precision NOT NULL,
	"drtg" double precision NOT NULL,
	"net_rtg" double precision NOT NULL,
	"eff" double precision NOT NULL
);
--> statement-breakpoint
ALTER TABLE "team_game_stats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "team_sanctions" (
	"team" text PRIMARY KEY NOT NULL,
	"points_delta" integer NOT NULL,
	"reason" text DEFAULT 'Sanción administrativa FUBB LUB 26/27' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "team_sanctions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pbp_events" ADD CONSTRAINT "pbp_events_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_game_stats" ADD CONSTRAINT "player_game_stats_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shots" ADD CONSTRAINT "shots_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_game_stats" ADD CONSTRAINT "team_game_stats_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "games_season_sort_idx" ON "games" USING btree ("season_sort_key");--> statement-breakpoint
CREATE UNIQUE INDEX "pbp_events_game_action_idx" ON "pbp_events" USING btree ("game_id","action_number");--> statement-breakpoint
CREATE INDEX "pbp_events_game_period_idx" ON "pbp_events" USING btree ("game_id","period");--> statement-breakpoint
CREATE UNIQUE INDEX "player_game_stats_unique_idx" ON "player_game_stats" USING btree ("game_id","team","player_name");--> statement-breakpoint
CREATE INDEX "player_game_stats_team_player_idx" ON "player_game_stats" USING btree ("team","player_name");--> statement-breakpoint
CREATE UNIQUE INDEX "shots_game_action_idx" ON "shots" USING btree ("game_id","action_number","team");--> statement-breakpoint
CREATE INDEX "shots_team_zone_idx" ON "shots" USING btree ("team","zone");--> statement-breakpoint
CREATE INDEX "shots_defender_zone_idx" ON "shots" USING btree ("defender_team","zone");--> statement-breakpoint
CREATE INDEX "shots_player_idx" ON "shots" USING btree ("team","player_full");--> statement-breakpoint
CREATE INDEX "sync_logs_created_at_idx" ON "sync_logs" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "team_game_stats_game_team_idx" ON "team_game_stats" USING btree ("game_id","team");--> statement-breakpoint
CREATE INDEX "team_game_stats_team_idx" ON "team_game_stats" USING btree ("team");--> statement-breakpoint
CREATE POLICY "games_public_read" ON "games" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "pbp_events_public_read" ON "pbp_events" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "player_game_stats_public_read" ON "player_game_stats" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "shots_public_read" ON "shots" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "team_game_stats_public_read" ON "team_game_stats" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "team_sanctions_public_read" ON "team_sanctions" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (true);