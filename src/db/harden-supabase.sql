-- Hardening & Best Practices migration for existing Rumbo Basket Supabase DB
-- Idempotent and non-destructive: preserves all existing rows.

BEGIN;

-- 1. Upgrade timestamp columns to timestamptz (UTC)
ALTER TABLE public.games
  ALTER COLUMN synced_at TYPE timestamptz USING synced_at AT TIME ZONE 'UTC';
ALTER TABLE public.team_sanctions
  ALTER COLUMN updated_at TYPE timestamptz USING updated_at AT TIME ZONE 'UTC';
ALTER TABLE public.sync_logs
  ALTER COLUMN created_at TYPE timestamptz USING created_at AT TIME ZONE 'UTC';

-- 2. Upgrade integer PKs to bigint to prevent 32-bit overflow
ALTER TABLE public.team_game_stats ALTER COLUMN id TYPE bigint;
ALTER TABLE public.player_game_stats ALTER COLUMN id TYPE bigint;
ALTER TABLE public.shots ALTER COLUMN id TYPE bigint;
ALTER TABLE public.pbp_events ALTER COLUMN id TYPE bigint;
ALTER TABLE public.sync_logs ALTER COLUMN id TYPE bigint;

-- 3. Add missing query and composite indexes
CREATE INDEX IF NOT EXISTS games_season_sort_idx ON public.games (season_sort_key);
CREATE INDEX IF NOT EXISTS team_game_stats_team_idx ON public.team_game_stats (team);
CREATE INDEX IF NOT EXISTS player_game_stats_team_player_idx ON public.player_game_stats (team, player_name);
CREATE INDEX IF NOT EXISTS shots_team_zone_idx ON public.shots (team, zone);
CREATE INDEX IF NOT EXISTS shots_defender_zone_idx ON public.shots (defender_team, zone);
CREATE INDEX IF NOT EXISTS shots_player_idx ON public.shots (team, player_full);
CREATE INDEX IF NOT EXISTS pbp_events_game_period_idx ON public.pbp_events (game_id, period);
CREATE INDEX IF NOT EXISTS sync_logs_created_at_idx ON public.sync_logs (created_at);

-- 4. Add CHECK constraints (verified against real LUB 26/27 data)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shots_shot_type_check' AND conrelid = 'public.shots'::regclass) THEN
    ALTER TABLE public.shots
      ADD CONSTRAINT shots_shot_type_check CHECK (shot_type IN ('2pt', '3pt'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shots_shot_points_check' AND conrelid = 'public.shots'::regclass) THEN
    ALTER TABLE public.shots
      ADD CONSTRAINT shots_shot_points_check CHECK (shot_points IN (0, 2, 3));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sync_logs_source_check' AND conrelid = 'public.sync_logs'::regclass) THEN
    ALTER TABLE public.sync_logs
      ADD CONSTRAINT sync_logs_source_check CHECK (source IN ('fiba_game', 'fiba_competition', 'csv_seed'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sync_logs_status_check' AND conrelid = 'public.sync_logs'::regclass) THEN
    ALTER TABLE public.sync_logs
      ADD CONSTRAINT sync_logs_status_check CHECK (status IN ('ok', 'error'));
  END IF;
END $$;

-- 5. Least-privilege grants for Data API roles (anon, authenticated)
--    Writes happen ONLY from server-side Drizzle (postgres role), never browser clients.
--    sync_logs is strictly internal (no anon/authenticated access).
REVOKE ALL ON TABLE
  public.games,
  public.team_game_stats,
  public.player_game_stats,
  public.shots,
  public.pbp_events,
  public.team_sanctions,
  public.sync_logs
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.games,
  public.team_game_stats,
  public.player_game_stats,
  public.shots,
  public.pbp_events,
  public.team_sanctions
TO anon, authenticated;

-- Revoke sequence privileges from anon/authenticated (defense in depth)
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- 6. Enable Row Level Security (RLS) on ALL 7 tables in public schema
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_game_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_game_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pbp_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_sanctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_logs ENABLE ROW LEVEL SECURITY;

-- 7. Explicit read-only SELECT policies on the 6 public analytics tables
--    (sync_logs intentionally has ZERO policies => default deny on Data API)
DROP POLICY IF EXISTS games_public_read ON public.games;
CREATE POLICY games_public_read ON public.games
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS team_game_stats_public_read ON public.team_game_stats;
CREATE POLICY team_game_stats_public_read ON public.team_game_stats
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS player_game_stats_public_read ON public.player_game_stats;
CREATE POLICY player_game_stats_public_read ON public.player_game_stats
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS shots_public_read ON public.shots;
CREATE POLICY shots_public_read ON public.shots
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS pbp_events_public_read ON public.pbp_events;
CREATE POLICY pbp_events_public_read ON public.pbp_events
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS team_sanctions_public_read ON public.team_sanctions;
CREATE POLICY team_sanctions_public_read ON public.team_sanctions
  FOR SELECT TO anon, authenticated USING (true);

COMMIT;

-- 8. Refresh planner statistics
ANALYZE public.games;
ANALYZE public.team_game_stats;
ANALYZE public.player_game_stats;
ANALYZE public.shots;
ANALYZE public.pbp_events;
ANALYZE public.team_sanctions;
ANALYZE public.sync_logs;
