-- TasteSync Phase 2 — fix missing updated_at on comparison_participants
--
-- Root cause:
--   Migration 0001 (0001_initial_schema.sql) created public.comparison_participants
--   with created_at but NO updated_at column, yet it still installed the
--   participants_set_updated_at BEFORE UPDATE trigger on that table. The shared
--   trigger function public.set_updated_at() assigns new.updated_at := now(), so
--   every UPDATE on comparison_participants (save_progress, submit_ratings / "Finish
--   Rating") fails with:
--     record "new" has no field "updated_at"
--
--   The other updated_at tables (profiles, comparison_sessions, ratings) already have
--   the column. comparison_results has no updated_at, but its trigger
--   prevent_result_rewrite() never touches updated_at, so it is unaffected.
--
-- Fix:
--   Add the missing updated_at column (timestamptz, default now(), matching the other
--   tables) and re-install the trigger idempotently. Existing rows are backfilled with
--   now(). RLS policies, RPC functions, ratings/session logic and security triggers are
--   completely untouched. RLS stays enabled; no security trigger is removed or disabled.

alter table if exists public.comparison_participants
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists participants_set_updated_at on public.comparison_participants;
create trigger participants_set_updated_at before update on public.comparison_participants
  for each row execute function public.set_updated_at();
