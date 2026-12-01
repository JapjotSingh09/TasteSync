-- TasteSync Phase 2 — RLS, secure RPCs and server-side result calculation
-- Every state transition happens in a SECURITY DEFINER function. Clients never
-- supply participant IDs, submitted flags, scores or other users' ratings.

-- ---------------------------------------------------------------------------
-- Pure helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_valid_question(p_question_id text)
returns boolean language sql immutable
set search_path = public, extensions, pg_temp
as $$
  select coalesce(p_question_id in (
    'food-pizza', 'food-burger', 'food-sushi', 'food-pasta', 'food-ice-cream',
    'food-coffee', 'food-indian',
    'movies-action', 'movies-comedy', 'movies-horror', 'movies-scifi',
    'movies-romance', 'movies-thrillers', 'movies-animated',
    'places-mountains', 'places-beaches', 'places-city', 'places-forests',
    'places-historical', 'places-adventure'
  ), false);
$$;

create or replace function public.question_category(p_question_id text)
returns text language sql immutable
set search_path = public, extensions, pg_temp
as $$
  select split_part(p_question_id, '-', 1);
$$;

-- compatibility = round(100 - (sum(|a-b|) / (n * 4) * 100)), identical to TS.
create or replace function public.compatibility_score(p_a jsonb, p_b jsonb, p_prefix text default null)
returns integer language sql immutable
set search_path = public, extensions, pg_temp
as $$
  select case
    when count(*) = 0 then 0
    else round(100 - (
      sum(abs(
        coalesce((p_a ->> q.id)::integer, 0) - coalesce((p_b ->> q.id)::integer, 0)
      ))::numeric / (count(*) * 4)
    ) * 100)::integer
  end
  from (
    select unnest(array[
      'food-pizza', 'food-burger', 'food-sushi', 'food-pasta', 'food-ice-cream',
      'food-coffee', 'food-indian',
      'movies-action', 'movies-comedy', 'movies-horror', 'movies-scifi',
      'movies-romance', 'movies-thrillers', 'movies-animated',
      'places-mountains', 'places-beaches', 'places-city', 'places-forests',
      'places-historical', 'places-adventure'
    ]) as id
  ) q
  where p_prefix is null or public.question_category(q.id) = p_prefix;
$$;

-- ---------------------------------------------------------------------------
-- Identity / membership helpers (SECURITY DEFINER avoids recursive RLS reads)
-- ---------------------------------------------------------------------------
create or replace function public.ensure_profile(p_display_name text)
returns void language plpgsql security definer
set search_path = public, extensions, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  insert into public.profiles (id, display_name)
  values (auth.uid(), btrim(p_display_name))
  on conflict (id) do nothing;
end;
$$;

create or replace function public.is_session_member(p_session_id uuid)
returns boolean language plpgsql stable security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_result boolean;
begin
  if auth.uid() is null then return false; end if;
  select exists (
    select 1 from public.comparison_participants cp
    where cp.session_id = p_session_id and cp.profile_id = auth.uid()
  ) into v_result;
  return v_result;
end;
$$;

create or replace function public.my_participant_id(p_session_id uuid)
returns uuid language plpgsql stable security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then return null; end if;
  select cp.id into v_id
  from public.comparison_participants cp
  where cp.session_id = p_session_id and cp.profile_id = auth.uid()
  limit 1;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Creation and joining
-- ---------------------------------------------------------------------------
create or replace function public.create_comparison_session(
  p_person_a_name text,
  p_person_b_name text
)
returns jsonb language plpgsql security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_id uuid;
  v_code text;
  v_a text := btrim(p_person_a_name);
  v_b text := btrim(p_person_b_name);
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if char_length(v_a) < 2 or char_length(v_b) < 2
     or char_length(v_a) > 24 or char_length(v_b) > 24 then
    raise exception 'Names must be between 2 and 24 characters' using errcode = '22023';
  end if;
  if lower(v_a) = lower(v_b) then
    raise exception 'The two people need different names' using errcode = '22023';
  end if;

  perform public.ensure_profile(v_a);

  loop
    v_code := upper(substr(encode(extensions.gen_random_bytes(6), 'hex'), 1, 8));
    exit when not exists (
      select 1 from public.comparison_sessions where invitation_code = v_code
    );
  end loop;

  insert into public.comparison_sessions
    (invitation_code, created_by, person_a_name, person_b_name)
  values (v_code, auth.uid(), v_a, v_b)
  returning id into v_id;

  insert into public.comparison_participants
    (session_id, profile_id, slot, display_name)
  values (v_id, auth.uid(), 'A', v_a);

  return jsonb_build_object(
    'sessionId', v_id,
    'invitationCode', v_code,
    'personAName', v_a,
    'personBName', v_b
  );
end;
$$;

create or replace function public.get_comparison_session_state(p_session_id uuid)
returns jsonb language plpgsql stable security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_session public.comparison_sessions%rowtype;
  v_a public.comparison_participants%rowtype;
  v_b public.comparison_participants%rowtype;
  v_my_id uuid;
  v_is_a boolean;
begin
  if not public.is_session_member(p_session_id) then
    raise exception 'You are not a participant in this comparison' using errcode = '42501';
  end if;

  select * into v_session from public.comparison_sessions where id = p_session_id;
  if not found then
    raise exception 'Comparison not found' using errcode = '22023';
  end if;
  select * into v_a from public.comparison_participants where session_id = p_session_id and slot = 'A';
  select * into v_b from public.comparison_participants where session_id = p_session_id and slot = 'B';

  v_my_id := public.my_participant_id(p_session_id);
  v_is_a := (v_a.id = v_my_id);

  return jsonb_build_object(
    'id', v_session.id,
    'invitationCode', v_session.invitation_code,
    'status', v_session.status,
    'personAName', coalesce(v_a.display_name, v_session.person_a_name),
    'personBName', coalesce(v_b.display_name, v_session.person_b_name),
    'mySlot', case when v_is_a then 'A' else 'B' end,
    'mySubmitted', case when v_is_a then v_a.submitted_at else v_b.submitted_at end is not null,
    'otherSubmitted', case when v_is_a then v_b.submitted_at else v_a.submitted_at end is not null,
    'myCurrentIndex', case when v_is_a then v_a.current_question_index else v_b.current_question_index end
  );
end;
$$;

create or replace function public.join_comparison_session(
  p_invitation_code text,
  p_display_name text
)
returns jsonb language plpgsql security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_id uuid;
  v_status text;
  v_code text := upper(btrim(p_invitation_code));
  v_name text := btrim(p_display_name);
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 24 then
    raise exception 'Name must be between 2 and 24 characters' using errcode = '22023';
  end if;

  select id, status into v_id, v_status
  from public.comparison_sessions where invitation_code = v_code;
  if v_id is null then
    raise exception 'Invalid invitation code' using errcode = '22023';
  end if;
  if v_status <> 'waiting' then
    raise exception 'This comparison is no longer accepting participants' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.comparison_participants
    where session_id = v_id and profile_id = auth.uid()
  ) then
    raise exception 'You already hold a slot in this comparison' using errcode = '42501';
  end if;

  perform public.ensure_profile(v_name);
  insert into public.comparison_participants
    (session_id, profile_id, slot, display_name)
  values (v_id, auth.uid(), 'B', v_name);

  update public.comparison_sessions
  set person_b_name = v_name, status = 'in_progress', updated_at = now()
  where id = v_id;

  return public.get_comparison_session_state(v_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Incremental rating writes and progress (own participant only)
-- ---------------------------------------------------------------------------
create or replace function public.save_rating(
  p_session_id uuid,
  p_question_id text,
  p_rating integer
)
returns jsonb language plpgsql security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_pid uuid := public.my_participant_id(p_session_id);
  v_status text;
begin
  if v_pid is null then
    raise exception 'You are not a participant in this comparison' using errcode = '42501';
  end if;
  select status into v_status from public.comparison_sessions where id = p_session_id;
  if v_status = 'completed' then
    raise exception 'This comparison is already completed' using errcode = '22023';
  end if;
  if exists (select 1 from public.comparison_participants where id = v_pid and submitted_at is not null) then
    raise exception 'Submitted ratings cannot be modified' using errcode = '22023';
  end if;
  if not public.is_valid_question(p_question_id) then
    raise exception 'Invalid question id' using errcode = '22023';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be an integer from 1 to 5' using errcode = '22023';
  end if;

  insert into public.ratings (session_id, participant_id, question_id, rating)
  values (p_session_id, v_pid, p_question_id, p_rating)
  on conflict (participant_id, question_id)
  do update set rating = excluded.rating, updated_at = now();

  return jsonb_build_object('saved', true, 'questionId', p_question_id, 'rating', p_rating);
end;
$$;

create or replace function public.save_progress(p_session_id uuid, p_current_index integer)
returns jsonb language plpgsql security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_pid uuid := public.my_participant_id(p_session_id);
begin
  if v_pid is null then
    raise exception 'You are not a participant in this comparison' using errcode = '42501';
  end if;
  if p_current_index is null or p_current_index < 0 or p_current_index > 19 then
    raise exception 'Question index must be between 0 and 19' using errcode = '22023';
  end if;
  update public.comparison_participants
  set current_question_index = p_current_index
  where id = v_pid and submitted_at is null;
  return jsonb_build_object('saved', true, 'currentIndex', p_current_index);
end;
$$;

create or replace function public.get_my_ratings(p_session_id uuid)
returns jsonb language plpgsql stable security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_pid uuid := public.my_participant_id(p_session_id);
  v_result jsonb;
begin
  if v_pid is null then
    raise exception 'You are not a participant in this comparison' using errcode = '42501';
  end if;
  select coalesce(jsonb_object_agg(r.question_id, r.rating), '{}'::jsonb)
  into v_result
  from public.ratings r where r.participant_id = v_pid;
  return v_result;
end;
$$;

-- ---------------------------------------------------------------------------
-- Submission, server-side calculation and result retrieval
-- ---------------------------------------------------------------------------
create or replace function public.submit_ratings(p_session_id uuid, p_ratings jsonb)
returns jsonb language plpgsql security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_pid uuid := public.my_participant_id(p_session_id);
  v_status text;
  v_count integer;
  v_submitted integer;
  v_both boolean;
  v_a jsonb;
  v_b jsonb;
  v_overall integer;
  v_food integer;
  v_movies integer;
  v_places integer;
  v_exact integer;
  v_avg_diff numeric(4,2);
  v_details jsonb;
  v_new_status text;
begin
  if v_pid is null then
    raise exception 'You are not a participant in this comparison' using errcode = '42501';
  end if;
  select status into v_status from public.comparison_sessions where id = p_session_id;
  if v_status = 'completed' then
    raise exception 'This comparison is already completed' using errcode = '22023';
  end if;
  if exists (select 1 from public.comparison_participants where id = v_pid and submitted_at is not null) then
    raise exception 'Ratings have already been submitted' using errcode = '22023';
  end if;

  if jsonb_typeof(p_ratings) is distinct from 'object' then
    raise exception 'Ratings must be a JSON object' using errcode = '22023';
  end if;
  select count(*) into v_count from jsonb_object_keys(p_ratings);
  if v_count <> 20 then
    raise exception 'Exactly 20 ratings are required' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_object_keys(p_ratings) k where not public.is_valid_question(k)) then
    raise exception 'Unknown question id in ratings' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each(p_ratings) e
    where case
      when jsonb_typeof(e.value) <> 'number' then true
      else (e.value #>> '{}')::numeric not between 1 and 5
           or (e.value #>> '{}')::numeric <> floor((e.value #>> '{}')::numeric)
    end
  ) then
    raise exception 'Every rating must be an integer from 1 to 5' using errcode = '22023';
  end if;

  insert into public.ratings (session_id, participant_id, question_id, rating)
  select p_session_id, v_pid, e.key, (e.value #>> '{}')::integer
  from jsonb_each(p_ratings) e
  on conflict (participant_id, question_id)
  do update set rating = excluded.rating, updated_at = now();

  select count(*) into v_count from public.ratings where participant_id = v_pid;
  if v_count <> 20 then
    raise exception 'All 20 ratings must be saved before submission' using errcode = '22023';
  end if;

  update public.comparison_participants set submitted_at = now() where id = v_pid;

  select count(*) into v_submitted
  from public.comparison_participants
  where session_id = p_session_id and submitted_at is not null;
  v_both := v_submitted = 2;

  if v_both then
    select coalesce(jsonb_object_agg(r.question_id, r.rating), '{}'::jsonb)
    into v_a
    from public.ratings r
    join public.comparison_participants cp on cp.id = r.participant_id
    where r.session_id = p_session_id and cp.slot = 'A';

    select coalesce(jsonb_object_agg(r.question_id, r.rating), '{}'::jsonb)
    into v_b
    from public.ratings r
    join public.comparison_participants cp on cp.id = r.participant_id
    where r.session_id = p_session_id and cp.slot = 'B';

    v_overall := public.compatibility_score(v_a, v_b);
    v_food := public.compatibility_score(v_a, v_b, 'food');
    v_movies := public.compatibility_score(v_a, v_b, 'movies');
    v_places := public.compatibility_score(v_a, v_b, 'places');

    select count(*) into v_exact
    from (
      select unnest(array[
        'food-pizza', 'food-burger', 'food-sushi', 'food-pasta', 'food-ice-cream',
        'food-coffee', 'food-indian',
        'movies-action', 'movies-comedy', 'movies-horror', 'movies-scifi',
        'movies-romance', 'movies-thrillers', 'movies-animated',
        'places-mountains', 'places-beaches', 'places-city', 'places-forests',
        'places-historical', 'places-adventure'
      ]) as id
    ) q
    where (v_a ->> q.id)::integer = (v_b ->> q.id)::integer;

    select round((
      sum(abs((v_a ->> q.id)::integer - (v_b ->> q.id)::integer))::numeric / 20
    ), 2) into v_avg_diff
    from (
      select unnest(array[
        'food-pizza', 'food-burger', 'food-sushi', 'food-pasta', 'food-ice-cream',
        'food-coffee', 'food-indian',
        'movies-action', 'movies-comedy', 'movies-horror', 'movies-scifi',
        'movies-romance', 'movies-thrillers', 'movies-animated',
        'places-mountains', 'places-beaches', 'places-city', 'places-forests',
        'places-historical', 'places-adventure'
      ]) as id
    ) q;

    v_details := jsonb_build_object(
      'categories', jsonb_build_array(
        jsonb_build_object(
          'category', 'food', 'label', 'Food', 'score', v_food, 'itemCount', 7,
          'averageA', (select round(avg((v_a ->> q.id)::numeric), 1) from (
            select unnest(array['food-pizza','food-burger','food-sushi','food-pasta','food-ice-cream','food-coffee','food-indian']) as id
          ) q),
          'averageB', (select round(avg((v_b ->> q.id)::numeric), 1) from (
            select unnest(array['food-pizza','food-burger','food-sushi','food-pasta','food-ice-cream','food-coffee','food-indian']) as id
          ) q)
        ),
        jsonb_build_object(
          'category', 'movies', 'label', 'Movies', 'score', v_movies, 'itemCount', 7,
          'averageA', (select round(avg((v_a ->> q.id)::numeric), 1) from (
            select unnest(array['movies-action','movies-comedy','movies-horror','movies-scifi','movies-romance','movies-thrillers','movies-animated']) as id
          ) q),
          'averageB', (select round(avg((v_b ->> q.id)::numeric), 1) from (
            select unnest(array['movies-action','movies-comedy','movies-horror','movies-scifi','movies-romance','movies-thrillers','movies-animated']) as id
          ) q)
        ),
        jsonb_build_object(
          'category', 'places', 'label', 'Places', 'score', v_places, 'itemCount', 6,
          'averageA', (select round(avg((v_a ->> q.id)::numeric), 1) from (
            select unnest(array['places-mountains','places-beaches','places-city','places-forests','places-historical','places-adventure']) as id
          ) q),
          'averageB', (select round(avg((v_b ->> q.id)::numeric), 1) from (
            select unnest(array['places-mountains','places-beaches','places-city','places-forests','places-historical','places-adventure']) as id
          ) q)
        )
      ),
      'exactMatchCount', v_exact,
      'averageDifference', v_avg_diff
    );

    insert into public.comparison_results
      (session_id, overall_score, food_score, movies_score, places_score,
       exact_match_count, average_difference, ratings, details)
    values
      (p_session_id, v_overall, v_food, v_movies, v_places,
       v_exact, v_avg_diff, jsonb_build_object('A', v_a, 'B', v_b), v_details)
    on conflict (session_id) do nothing;

    update public.comparison_sessions
    set status = 'completed', completed_at = now(), updated_at = now()
    where id = p_session_id;
    v_new_status := 'completed';
  else
    update public.comparison_sessions
    set status = 'in_progress', updated_at = now()
    where id = p_session_id;
    v_new_status := 'in_progress';
  end if;

  return jsonb_build_object(
    'submitted', true,
    'bothSubmitted', v_both,
    'status', v_new_status
  );
end;
$$;

create or replace function public.get_comparison_results(p_session_id uuid)
returns jsonb language plpgsql stable security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_result public.comparison_results%rowtype;
  v_status text;
  v_submitted integer;
begin
  if not public.is_session_member(p_session_id) then
    raise exception 'You are not a participant in this comparison' using errcode = '42501';
  end if;

  select status into v_status from public.comparison_sessions where id = p_session_id;
  select count(*) into v_submitted
  from public.comparison_participants
  where session_id = p_session_id and submitted_at is not null;

  -- Results (and the rating maps inside them) stay hidden until both submit.
  if v_status is distinct from 'completed' or v_submitted <> 2 then
    return null;
  end if;

  select * into v_result from public.comparison_results where session_id = p_session_id;
  if not found then return null; end if;

  return jsonb_build_object(
    'overall', v_result.overall_score,
    'categories', v_result.details -> 'categories',
    'details', v_result.details,
    'ratings', v_result.ratings,
    'exactMatchCount', v_result.exact_match_count,
    'averageDifference', v_result.average_difference,
    'calculatedAt', v_result.calculated_at
  );
end;
$$;

create or replace function public.delete_comparison_session(p_session_id uuid)
returns boolean language plpgsql security definer
set search_path = public, extensions, pg_temp
as $$
begin
  if not public.is_session_member(p_session_id) then
    raise exception 'You are not a participant in this comparison' using errcode = '42501';
  end if;
  delete from public.comparison_sessions where id = p_session_id;
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security — direct table access; writes only via the RPCs above
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.comparison_sessions enable row level security;
alter table public.comparison_participants enable row level security;
alter table public.ratings enable row level security;
alter table public.comparison_results enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists sessions_select_members on public.comparison_sessions;
create policy sessions_select_members on public.comparison_sessions
  for select to authenticated using (public.is_session_member(id));

drop policy if exists participants_select_members on public.comparison_participants;
create policy participants_select_members on public.comparison_participants
  for select to authenticated using (public.is_session_member(session_id));

-- Strictly own ratings only. The other person's ratings are never readable
-- directly from this table — only via get_comparison_results after both submit.
drop policy if exists ratings_select_own on public.ratings;
create policy ratings_select_own on public.ratings
  for select to authenticated using (
    exists (
      select 1 from public.comparison_participants cp
      where cp.id = ratings.participant_id and cp.profile_id = auth.uid()
    )
  );

drop policy if exists results_select_members_completed on public.comparison_results;
create policy results_select_members_completed on public.comparison_results
  for select to authenticated using (
    public.is_session_member(session_id)
    and exists (
      select 1 from public.comparison_sessions s
      where s.id = session_id and s.status = 'completed'
    )
  );

revoke all on table public.profiles, public.comparison_sessions,
  public.comparison_participants, public.ratings, public.comparison_results
  from anon, authenticated;
grant select on table public.profiles, public.comparison_sessions,
  public.comparison_participants, public.ratings, public.comparison_results
  to authenticated;

grant execute on function public.create_comparison_session(text, text),
  public.join_comparison_session(text, text),
  public.get_comparison_session_state(uuid),
  public.save_rating(uuid, text, integer),
  public.save_progress(uuid, integer),
  public.get_my_ratings(uuid),
  public.submit_ratings(uuid, jsonb),
  public.get_comparison_results(uuid),
  public.delete_comparison_session(uuid)
  to authenticated;

grant execute on function public.is_valid_question(text),
  public.compatibility_score(jsonb, jsonb, text),
  public.is_session_member(uuid)
  to authenticated;
