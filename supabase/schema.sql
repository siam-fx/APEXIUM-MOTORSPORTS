-- APEXIUM MOTORSPORTS — Supabase schema. Run in Supabase SQL Editor.
-- Every user-owned table has user_id + Row Level Security: users only see their own rows.
create extension if not exists pgcrypto;

-- Practical sync table used by the app (whole workspace JSON, RLS-protected)
create table if not exists public.apexium_workspaces(
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now());

-- Normalized tables (for future/query use; same RLS pattern)
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,
  display_name text, driver_number text, country text, simulator text, category text, bio text, goals text,
  visibility text default 'private', created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.user_settings(user_id uuid primary key references auth.users(id) on delete cascade,
  theme text default 'dark', units text default 'metric', timezone text, notifications jsonb default '{}');
create table if not exists public.tracks(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, country text, layout text, type text, length_km numeric, corners int, favorite boolean default false,
  notes text, corner_notes text, goals text, image_url text, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.cars(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  manufacturer text, model text not null, class text, category text, drivetrain text, specs text, favorite boolean default false,
  notes text, image_url text, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.championships(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, description text, category text, start_date date, end_date date,
  points jsonb default '[25,18,15,12,10,8,6,4,2,1]', pole_bonus int default 1, fastest_bonus int default 1, notes text,
  created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.races(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  championship_id uuid references public.championships(id) on delete set null,
  track_id uuid references public.tracks(id) on delete set null,
  car_id uuid references public.cars(id) on delete set null,
  name text not null, game text, starts_at timestamptz, session_type text, car_class text,
  practice_min int, quali_min int, race_min int, lap_count int, weather text, track_condition text, ai_difficulty text,
  start_pos int, finish_pos int, quali_pos int, laps_done int, best_lap text, avg_lap text,
  pole boolean default false, fastest_lap boolean default false,
  overtakes int default 0, defenses int default 0, incidents int default 0, off_track int default 0,
  spins int default 0, collisions int default 0, penalties text, pit_stops int default 0,
  status text default 'scheduled', notes text, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.lap_times(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  race_id uuid references public.races(id) on delete set null, track_id uuid references public.tracks(id) on delete set null,
  car_id uuid references public.cars(id) on delete set null, lap_date date, lap_number int, lap_time text not null,
  source text default 'manual', notes text, created_at timestamptz default now());
create table if not exists public.car_setups(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  car_id uuid references public.cars(id) on delete set null, track_id uuid references public.tracks(id) on delete set null,
  name text not null, simulator text, version text, params jsonb default '{}', changes text, notes text,
  created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.hardware_profiles(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, device text, manufacturer text, input_type text, settings jsonb default '{}', notes text,
  created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.training_goals(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  topic text, goal text not null, target text, progress int default 0, status text default 'active', notes text,
  created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.endurance_events(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, event_date date, duration_h numeric, track_id uuid references public.tracks(id) on delete set null,
  car_id uuid references public.cars(id) on delete set null, team text, stints text, fuel text, tyres text,
  pit_plan text, actual text, notes text, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.achievements(id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  title text not null, description text, achieved_at timestamptz default now());

create index if not exists races_user_date on public.races(user_id, starts_at);
create index if not exists laps_user_track on public.lap_times(user_id, track_id);

-- Row Level Security on every table
do $$ declare t text; begin
  foreach t in array array['apexium_workspaces','profiles','user_settings','tracks','cars','championships','races','lap_times','car_setups','hardware_profiles','training_goals','endurance_events','achievements']
  loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

-- Policies: owner-only access (profiles keyed by id, others by user_id)
create policy "own workspace" on public.apexium_workspaces for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "own profile" on public.profiles for all using (auth.uid()=id) with check (auth.uid()=id);
do $$ declare t text; begin
  foreach t in array array['user_settings','tracks','cars','championships','races','lap_times','car_setups','hardware_profiles','training_goals','endurance_events','achievements']
  loop execute format('create policy "own rows" on public.%I for all using (auth.uid()=user_id) with check (auth.uid()=user_id)', t); end loop;
end $$;
