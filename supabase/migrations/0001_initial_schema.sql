-- TasteSync Phase 2 — initial schema
-- Run in a Supabase SQL editor or with `supabase db push`.
-- 20 questions are enforced by a CHECK constraint (no extra lookup table needed).

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 24),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.comparison_sessions (
  id uuid primary key default gen_random_uuid(),
  invitation_code text not null unique check (invitation_code ~ '^[A-Z0-9]{8}$'),
  created_by uuid not null references public.profiles(id) on delete cascade,
  person_a_name text not null check (char_length(btrim(person_a_name)) between 2 and 24),
  person_b_name text not null check (char_length(btrim(person_b_name)) between 2 and 24),
  status text not null default 'waiting' check (status in ('waiting', 'in_progress', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.comparison_participants (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.comparison_sessions(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  slot text not null check (slot in ('A', 'B')),
  display_name text not null check (char_length(btrim(display_name)) between 2 and 24),
  current_question_index integer not null default 0 check (current_question_index between 0 and 19),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint comparison_participants_session_slot_key unique (session_id, slot),
  constraint comparison_participants_session_profile_key unique (session_id, profile_id),
  constraint comparison_participants_session_id_key unique (session_id, id)
);

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.comparison_sessions(id) on delete cascade,
  participant_id uuid not null references public.comparison_participants(id) on delete cascade,
  question_id text not null check (
    question_id in (
      'food-pizza', 'food-burger', 'food-sushi', 'food-pasta', 'food-ice-cream',
      'food-coffee', 'food-indian',
      'movies-action', 'movies-comedy', 'movies-horror', 'movies-scifi',
      'movies-romance', 'movies-thrillers', 'movies-animated',
      'places-mountains', 'places-beaches', 'places-city', 'places-forests',
      'places-historical', 'places-adventure'
    )
  ),
  rating integer not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ratings_one_per_question unique (participant_id, question_id),
  constraint ratings_session_participant_key unique (session_id, participant_id, question_id),
  constraint ratings_session_participant_fkey
    foreign key (session_id, participant_id)
    references public.comparison_participants (session_id, id) on delete cascade
);

create table if not exists public.comparison_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.comparison_sessions(id) on delete cascade,
  overall_score integer not null check (overall_score between 0 and 100),
  food_score integer not null check (food_score between 0 and 100),
  movies_score integer not null check (movies_score between 0 and 100),
  places_score integer not null check (places_score between 0 and 100),
  exact_match_count integer not null check (exact_match_count between 0 and 20),
  average_difference numeric(4, 2) not null check (average_difference between 0 and 4),
  -- { "A": { questionId: rating, ... }, "B": { ... } } — only written once both submit.
  ratings jsonb not null,
  -- Server-generated summary (labels, averages, counts). Full MatchResult detail is
  -- reconstructed in the client from these authoritative ratings by calculateMatch.ts.
  details jsonb not null default '{}'::jsonb,
  calculated_at timestamptz not null default now()
);

create index if not exists comparison_sessions_created_by_idx on public.comparison_sessions (created_by);
create index if not exists comparison_participants_profile_idx on public.comparison_participants (profile_id);
create index if not exists ratings_session_idx on public.ratings (session_id);
create index if not exists ratings_participant_idx on public.ratings (participant_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, extensions, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists sessions_set_updated_at on public.comparison_sessions;
create trigger sessions_set_updated_at before update on public.comparison_sessions
  for each row execute function public.set_updated_at();
drop trigger if exists participants_set_updated_at on public.comparison_participants;
create trigger participants_set_updated_at before update on public.comparison_participants
  for each row execute function public.set_updated_at();
drop trigger if exists ratings_set_updated_at on public.ratings;
create trigger ratings_set_updated_at before update on public.ratings
  for each row execute function public.set_updated_at();

-- Results are insert-only: they cannot be rewritten after calculation.
create or replace function public.prevent_result_rewrite()
returns trigger
language plpgsql
set search_path = public, extensions, pg_temp
as $$
begin
  raise exception 'comparison results are immutable';
end;
$$;

drop trigger if exists comparison_results_immutable on public.comparison_results;
create trigger comparison_results_immutable before update on public.comparison_results
  for each row execute function public.prevent_result_rewrite();
