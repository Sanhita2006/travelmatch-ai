-- TravelMatch AI database schema for Supabase (PostgreSQL).
-- Run this whole file once in: Supabase dashboard > SQL Editor > New query > Run.
-- Safe to re-run: every statement is idempotent.
--
-- Security model: every table has Row Level Security (RLS) ON. A signed-in user can only
-- read/write rows they own. The public "anon" key can read and write NOTHING.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 80),
  home_city    text check (home_city is null or char_length(home_city) <= 80),
  created_at   timestamptz not null default now()
);

-- Auto-create a profile row whenever someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)), 80))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------- travel_preferences (Travel DNA)
create table if not exists public.travel_preferences (
  user_id               uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  traveler_types        text[] not null default '{}',
  nonstop_only          boolean not null default false,
  flexible_cancellation boolean not null default false,
  min_hotel_rating      numeric(2,1) not null default 0 check (min_hotel_rating between 0 and 5),
  max_travel_hours      numeric(4,1) check (max_travel_hours is null or max_travel_hours between 1 and 60),
  preferred_airlines    text[] not null default '{}',
  hotel_preferences     text[] not null default '{}',
  accessibility         text[] not null default '{}',
  updated_at            timestamptz not null default now(),
  check (cardinality(traveler_types) <= 8 and cardinality(preferred_airlines) <= 10
         and cardinality(hotel_preferences) <= 10 and cardinality(accessibility) <= 10)
);

-- ------------------------------------------------------------------- trips
create table if not exists public.trips (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title       text not null check (char_length(title) between 1 and 120),
  origin      text not null check (char_length(origin) between 1 and 80),
  destination text not null check (char_length(destination) between 1 and 80),
  depart_date date not null,
  return_date date not null,
  travelers   int  not null check (travelers between 1 and 9),
  budget_usd  numeric(10,2) not null check (budget_usd > 0 and budget_usd <= 1000000),
  preferences text[] not null default '{}',
  notes       text check (notes is null or char_length(notes) <= 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (return_date > depart_date)
);
create index if not exists trips_user_idx on public.trips(user_id, created_at desc);

-- -------------------------------------------------------- saved_itineraries
create table if not exists public.saved_itineraries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  trip_id      uuid not null references public.trips(id) on delete cascade,
  strategy     text not null,
  selection    jsonb not null,          -- supplier option ids chosen per category
  items        jsonb not null default '[]',  -- snapshot of the chosen options (name, price, source...)
  total_usd    numeric(10,2) not null check (total_usd >= 0),
  baseline_usd numeric(10,2) not null check (baseline_usd >= 0),
  savings_usd  numeric(10,2) not null,
  score        int not null check (score between 0 and 100),
  data_source  text not null check (data_source in ('live','demo','cached','mixed')),
  fetched_at   timestamptz not null,
  created_at   timestamptz not null default now()
);
create index if not exists itin_trip_idx on public.saved_itineraries(trip_id);

-- ---------------------------------------------------------- search_history
create table if not exists public.search_history (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  origin      text not null check (char_length(origin) <= 80),
  destination text not null check (char_length(destination) <= 80),
  depart_date date not null,
  return_date date not null,
  travelers   int  not null check (travelers between 1 and 9),
  budget_usd  numeric(10,2) not null check (budget_usd > 0),
  preferences text[] not null default '{}',
  data_source text not null check (data_source in ('live','demo','cached','mixed')),
  created_at  timestamptz not null default now()
);
create index if not exists hist_user_idx on public.search_history(user_id, created_at desc);

-- ---------------------------------------------------- supplier_search_results (cache)
create table if not exists public.supplier_search_results (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  search_key  text not null check (char_length(search_key) <= 300),
  payload     jsonb not null,
  data_source text not null check (data_source in ('live','demo','cached','mixed')),
  fetched_at  timestamptz not null default now(),
  unique (user_id, search_key)
);

-- ------------------------------------------------------------ price_alerts
create table if not exists public.price_alerts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade default auth.uid(),
  trip_id          uuid not null references public.trips(id) on delete cascade,
  strategy         text not null default 'value',
  target_price_usd numeric(10,2) not null check (target_price_usd > 0),
  active           boolean not null default true,
  triggered_at     timestamptz,
  created_at       timestamptz not null default now()
);
create index if not exists alerts_user_idx on public.price_alerts(user_id);

-- Every price we record for an alert (the "previous prices" history).
create table if not exists public.price_snapshots (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  alert_id    uuid not null references public.price_alerts(id) on delete cascade,
  price_usd   numeric(10,2) not null check (price_usd >= 0),
  data_source text not null check (data_source in ('live','demo','cached','mixed')),
  simulated   boolean not null default false,  -- true = produced by the demo "simulate market move" button
  recorded_at timestamptz not null default now()
);
create index if not exists snaps_alert_idx on public.price_snapshots(alert_id, recorded_at);

-- ------------------------------------------------------------ group travel
-- A group belongs to ONE signed-in owner, who enters each member's preferences.
-- (Members do not need accounts. Invite links for real multi-user collaboration are a next step.)
create table if not exists public.group_trips (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name       text not null check (char_length(name) between 1 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.group_trip_members (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.group_trips(id) on delete cascade,
  member_name text not null check (char_length(member_name) between 1 and 60),
  created_at  timestamptz not null default now()
);

create table if not exists public.group_preferences (
  member_id        uuid primary key references public.group_trip_members(id) on delete cascade,
  budget_usd       numeric(10,2) not null check (budget_usd > 0),
  destinations     text[] not null default '{}' check (cardinality(destinations) <= 5),
  depart_date      date,
  return_date      date,
  hotel_min_rating numeric(2,1) not null default 0 check (hotel_min_rating between 0 and 5),
  activities       text[] not null default '{}' check (cardinality(activities) <= 8),
  comfort_level    int not null default 3 check (comfort_level between 1 and 5),
  check (return_date is null or depart_date is null or return_date >= depart_date)
);

-- ------------------------------------------------------------ user_feedback
create table if not exists public.user_feedback (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  trip_id    uuid references public.trips(id) on delete set null,
  rating     int not null check (rating between 1 and 5),
  message    text check (message is null or char_length(message) <= 1000),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- bookings (DEMO ONLY)
-- No payment, no supplier call. A record that the user pressed "Confirm Trip".
create table if not exists public.bookings (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade default auth.uid(),
  trip_id      uuid references public.trips(id) on delete set null,
  itinerary_id uuid references public.saved_itineraries(id) on delete set null,
  reference    text not null unique check (reference ~ '^TM-[A-Z0-9]{8}$'),
  status       text not null default 'demo_confirmed' check (status = 'demo_confirmed'),
  total_usd    numeric(10,2) not null check (total_usd >= 0),
  summary      jsonb not null default '{}',
  created_at   timestamptz not null default now()
);
create index if not exists book_user_idx on public.bookings(user_id, created_at desc);

-- ======================================================================= RLS
alter table public.profiles                enable row level security;
alter table public.travel_preferences      enable row level security;
alter table public.trips                   enable row level security;
alter table public.saved_itineraries       enable row level security;
alter table public.search_history          enable row level security;
alter table public.supplier_search_results enable row level security;
alter table public.price_alerts            enable row level security;
alter table public.price_snapshots         enable row level security;
alter table public.group_trips             enable row level security;
alter table public.group_trip_members      enable row level security;
alter table public.group_preferences       enable row level security;
alter table public.user_feedback           enable row level security;
alter table public.bookings                enable row level security;

-- Tables with a user_id column: owner-only access for the "authenticated" role. "anon" gets no policy = no access.
do $$
declare t text;
begin
  foreach t in array array['travel_preferences','trips','saved_itineraries','search_history',
                           'supplier_search_results','price_alerts','price_snapshots',
                           'user_feedback','bookings']
  loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format($p$create policy "own rows" on public.%I
                      for all to authenticated
                      using (user_id = (select auth.uid()))
                      with check (user_id = (select auth.uid()))$p$, t);
  end loop;
end $$;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "own groups" on public.group_trips;
create policy "own groups" on public.group_trips for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

drop policy if exists "own group members" on public.group_trip_members;
create policy "own group members" on public.group_trip_members for all to authenticated
  using (exists (select 1 from public.group_trips g where g.id = group_id and g.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.group_trips g where g.id = group_id and g.owner_id = (select auth.uid())));

drop policy if exists "own group prefs" on public.group_preferences;
create policy "own group prefs" on public.group_preferences for all to authenticated
  using (exists (select 1 from public.group_trip_members m join public.group_trips g on g.id = m.group_id
                 where m.id = member_id and g.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.group_trip_members m join public.group_trips g on g.id = m.group_id
                      where m.id = member_id and g.owner_id = (select auth.uid())));

-- Extra guard: a row's trip_id / itinerary_id must belong to the same user, so nobody can attach
-- their data to someone else's trip by guessing an id.
create or replace function public.assert_same_owner() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if new.trip_id is not null and not exists
     (select 1 from public.trips where id = new.trip_id and user_id = new.user_id) then
    raise exception 'trip does not belong to this user';
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['saved_itineraries','price_alerts','bookings','user_feedback']
  loop
    execute format('drop trigger if exists check_owner on public.%I', t);
    execute format('create trigger check_owner before insert or update on public.%I
                    for each row execute function public.assert_same_owner()', t);
  end loop;
end $$;
