-- RLS verification for TravelMatch AI. Run in Supabase SQL Editor AFTER schema.sql.
-- It creates two throwaway users, tries to break the rules as each of them, then ROLLS BACK
-- so nothing is left behind. Success = a list of PASS notices and no ERROR.
-- (If inserting into auth.users is blocked in your project, create two users in
--  Authentication > Users, put their ids in a and b below, and delete the insert line.)
begin;
do $$
declare
  a uuid := '11111111-1111-1111-1111-111111111111';
  b uuid := '22222222-2222-2222-2222-222222222222';
  trip_a uuid; grp_a uuid; mem_a uuid; alert_a uuid; itin_a uuid; n int; failed boolean;
begin
  insert into auth.users (id, email) values (a, 'rls-a@example.test'), (b, 'rls-b@example.test');

  -- ===== act as user A: everything below must work
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  execute 'set local role authenticated';
  insert into public.trips (title, origin, destination, depart_date, return_date, travelers, budget_usd)
    values ('A trip', 'Delhi', 'Bali', '2027-01-10', '2027-01-17', 2, 3000) returning id into trip_a;
  insert into public.travel_preferences (traveler_types, nonstop_only) values ('{comfort}', true);
  insert into public.saved_itineraries (trip_id, strategy, selection, total_usd, baseline_usd, savings_usd, score, data_source, fetched_at)
    values (trip_a, 'value', '{}', 2000, 2500, 500, 90, 'demo', now()) returning id into itin_a;
  insert into public.price_alerts (trip_id, target_price_usd) values (trip_a, 1800) returning id into alert_a;
  insert into public.price_snapshots (alert_id, price_usd, data_source) values (alert_a, 2000, 'demo');
  insert into public.group_trips (name) values ('A group') returning id into grp_a;
  insert into public.group_trip_members (group_id, member_name) values (grp_a, 'Asha') returning id into mem_a;
  insert into public.group_preferences (member_id, budget_usd) values (mem_a, 1500);
  insert into public.bookings (trip_id, itinerary_id, reference, total_usd) values (trip_a, itin_a, 'TM-ABCD2345', 2000);
  select count(*) into n from public.trips;
  assert n = 1, 'A should see own trip';
  raise notice 'PASS  A can create and read own data in every table';
  execute 'reset role';

  -- ===== act as user B: must see and change nothing of A's
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.trips;                    assert n = 0, 'B can read A trips';
  select count(*) into n from public.saved_itineraries;        assert n = 0, 'B can read A itineraries';
  select count(*) into n from public.price_alerts;             assert n = 0, 'B can read A alerts';
  select count(*) into n from public.price_snapshots;          assert n = 0, 'B can read A snapshots';
  select count(*) into n from public.group_trips;              assert n = 0, 'B can read A groups';
  select count(*) into n from public.group_trip_members;       assert n = 0, 'B can read A members';
  select count(*) into n from public.group_preferences;        assert n = 0, 'B can read A group prefs';
  select count(*) into n from public.travel_preferences;       assert n = 0, 'B can read A DNA';
  select count(*) into n from public.bookings;                 assert n = 0, 'B can read A bookings';
  raise notice 'PASS  B cannot read any of A''s rows';

  update public.trips set title = 'hacked' where id = trip_a;
  get diagnostics n = row_count;                               assert n = 0, 'B updated A trip';
  delete from public.trips where id = trip_a;
  get diagnostics n = row_count;                               assert n = 0, 'B deleted A trip';
  raise notice 'PASS  B cannot update or delete A''s trip';

  failed := false;
  begin insert into public.trips (user_id, title, origin, destination, depart_date, return_date, travelers, budget_usd)
        values (a, 'spoof', 'X', 'Y', '2027-01-10', '2027-01-12', 1, 100);
  exception when others then failed := true; end;
  assert failed, 'B inserted a trip owned by A';
  raise notice 'PASS  B cannot insert a row owned by A';

  failed := false;
  begin insert into public.saved_itineraries (trip_id, strategy, selection, total_usd, baseline_usd, savings_usd, score, data_source, fetched_at)
        values (trip_a, 'value', '{}', 1, 1, 0, 1, 'demo', now());
  exception when others then failed := true; end;
  assert failed, 'B attached an itinerary to A trip';
  raise notice 'PASS  B cannot attach data to A''s trip';

  failed := false;
  begin insert into public.group_trip_members (group_id, member_name) values (grp_a, 'intruder');
  exception when others then failed := true; end;
  assert failed, 'B added a member to A group';
  raise notice 'PASS  B cannot add members to A''s group';
  execute 'reset role';

  -- ===== anonymous (public key, not signed in): nothing at all
  execute 'set local role anon';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  failed := false;
  begin select count(*) into n from public.trips; exception when others then failed := true; n := 0; end;
  assert failed or n = 0, 'anon can read trips';
  failed := false;
  begin insert into public.search_history (origin, destination, depart_date, return_date, travelers, budget_usd, data_source)
        values ('a','b','2027-01-01','2027-01-02',1,100,'demo');
  exception when others then failed := true; end;
  assert failed, 'anon inserted history';
  raise notice 'PASS  anonymous visitors can read and write nothing';
  execute 'reset role';

  -- ===== A still sees own data
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.trips; assert n = 1, 'A lost own trip';
  execute 'reset role';
  raise notice 'PASS  A''s data is intact';
end $$;
rollback;
