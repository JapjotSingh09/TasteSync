-- TasteSync database security checks
-- Run this file against a Supabase database AFTER applying supabase/migrations/*:
--   psql "$SUPABASE_DB_URL" -f tests/database-security.sql
-- Everything happens inside a transaction and is rolled back at the end.
-- It creates two temporary auth users, plays a full two-person session and
-- asserts the RLS / RPC privacy boundaries.

begin;

create or replace function pg_temp.ts_assert(p_condition boolean, p_message text)
returns void language plpgsql as $$
begin
  if p_condition is not true then
    raise exception 'SECURITY TEST FAILED: %', p_message;
  end if;
end;
$$;

-- Deterministic test identities.
insert into auth.users (id, aud, role, email)
values
  ('11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated', 'tastesync-test-a@example.invalid'),
  ('22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'tastesync-test-b@example.invalid')
on conflict (id) do nothing;

do $$
declare
  v_a uuid := '11111111-1111-1111-1111-111111111111';
  v_b uuid := '22222222-2222-2222-2222-222222222222';
  v_session uuid;
  v_code text;
  v_created jsonb;
  v_state jsonb;
  v_ratings jsonb;
  v_auth jsonb;
begin
  -- 1. Person A creates a session while authenticated as A.
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  v_created := public.create_comparison_session('Alex', 'Sam');
  execute 'reset role';
  v_session := (v_created ->> 'sessionId')::uuid;
  v_code := v_created ->> 'invitationCode';
  perform pg_temp.ts_assert(v_code ~ '^[A-Z0-9]{8}$', 'invitation code format');
  raise notice 'PASS  Person A created a session with a unique invite code';

  -- 2. An uninvited third party cannot read the session at all.
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  begin
    perform public.get_comparison_session_state(v_session);
    raise exception 'SECURITY TEST FAILED: non-member read session state';
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.ts_assert(
    (select count(*) from public.comparison_sessions where id = v_session) = 0,
    'non-member must not see the session via RLS'
  );
  begin
    perform public.get_comparison_results(v_session);
    raise exception 'SECURITY TEST FAILED: non-member read results';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  raise notice 'PASS  Non-member is denied session access (RLS and RPC)';

  -- 3. Person B joins with the invite code.
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  v_state := public.join_comparison_session(v_code, 'Sam');
  perform pg_temp.ts_assert(v_state ->> 'mySlot' = 'B', 'joiner is Person B');
  perform pg_temp.ts_assert(v_state ->> 'personAName' = 'Alex', 'joiner sees Person A name');
  execute 'reset role';
  raise notice 'PASS  Person B joined using the invitation code';

  -- 4. Results stay locked while fewer than two people have submitted.
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  perform pg_temp.ts_assert(public.get_comparison_results(v_session) is null, 'results must be locked');

  -- A saves one rating and immediately submits a full identical set.
  perform public.save_rating(v_session, 'food-pizza', 4);
  select jsonb_object_agg(q.id, 3) into v_ratings
  from (
    select unnest(array[
      'food-pizza','food-burger','food-sushi','food-pasta','food-ice-cream',
      'food-coffee','food-indian','movies-action','movies-comedy','movies-horror',
      'movies-scifi','movies-romance','movies-thrillers','movies-animated',
      'places-mountains','places-beaches','places-city','places-forests',
      'places-historical','places-adventure'
    ]) as id
  ) q;
  perform public.submit_ratings(v_session, v_ratings);
  perform pg_temp.ts_assert(public.get_comparison_results(v_session) is null, 'results still locked after only A submits');

  -- 5. Submitted ratings cannot be modified.
  begin
    perform public.save_rating(v_session, 'food-pizza', 5);
    raise exception 'SECURITY TEST FAILED: submitted rating was modified';
  exception when sqlstate '22023' then null;
  end;
  execute 'reset role';
  raise notice 'PASS  Results locked until both submit; submitted ratings are immutable';

  -- 6. B rates; B cannot read A's individual ratings through RLS.
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_b, 'role', 'authenticated')::text, true);
  perform pg_temp.ts_assert(
    (select count(*) from public.ratings) = 0,
    'B must not see any ratings before B saves their own'
  );
  perform public.submit_ratings(v_session, v_ratings);
  perform pg_temp.ts_assert(
    (select count(*) from public.ratings) = 20,
    'B must only see B''s 20 ratings'
  );
  perform pg_temp.ts_assert(
    not exists (
      select 1 from public.ratings r
      join public.comparison_participants cp on cp.id = r.participant_id
      where cp.slot = 'A'
    ),
    'B must never see A''s individual ratings'
  );
  execute 'reset role';
  raise notice 'PASS  Each participant can only read their own ratings';

  -- 7. Once both submit, results unlock with the exact 100% score.
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_a, 'role', 'authenticated')::text, true);
  v_auth := public.get_comparison_results(v_session);
  perform pg_temp.ts_assert(v_auth is not null, 'results must unlock after both submit');
  perform pg_temp.ts_assert((v_auth ->> 'overall')::integer = 100, 'identical ratings score 100');
  perform pg_temp.ts_assert((v_auth -> 'ratings' -> 'A') is not null, 'result contains A ratings only after unlock');
  perform pg_temp.ts_assert((v_auth -> 'ratings' -> 'B') is not null, 'result contains B ratings only after unlock');
  execute 'reset role';
  raise notice 'PASS  Results unlock only after both submit and scores match the algorithm';

  -- 8. A non-member cannot delete the session.
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', '33333333-3333-3333-3333-333333333333', 'role', 'authenticated')::text, true);
  begin
    perform public.delete_comparison_session(v_session);
    raise exception 'SECURITY TEST FAILED: non-member deleted a session';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
  raise notice 'PASS  Non-member cannot delete the comparison';
end $$;

rollback;
