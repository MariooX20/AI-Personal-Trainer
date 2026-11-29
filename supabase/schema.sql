-- Run in Supabase Dashboard > SQL Editor.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  language text not null default 'ar' check (language in ('ar','en')),
  onboarding jsonb,                 -- raw onboarding answers
  onboarded boolean not null default false,
  targets jsonb,                    -- {kcal, protein, carbs, fat, meal_split}
  created_at timestamptz not null default now()
);
create table public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan jsonb not null, is_active boolean not null default true, created_at timestamptz not null default now());
create table public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan jsonb not null, is_active boolean not null default true, created_at timestamptz not null default now());
create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date, day_label text, completed boolean default false,
  sets jsonb, created_at timestamptz not null default now());
create table public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date, weight_kg numeric(5,1) not null, measurements jsonb,
  unique (user_id, log_date));
create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  channel text not null default 'coach' check (channel in ('coach','food')),
  role text not null check (role in ('user','assistant')), content text not null,
  created_at timestamptz not null default now());
-- Shared food table: values per 100 g (or per serving_g). source must say where numbers came from.
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null, name_en text not null,
  kcal numeric not null, protein numeric not null, carbs numeric not null, fat numeric not null,
  serving_g numeric, source text not null,          -- e.g. 'USDA:173410' or 'estimate'
  verified boolean not null default false,
  owner uuid references auth.users(id) on delete cascade);  -- null = global, set = user custom food
create table public.food_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  meal text not null check (meal in ('breakfast','lunch','dinner','snacks')),
  food_id uuid references public.foods(id) on delete set null,
  name text not null, quantity numeric not null, unit text not null check (unit in ('g','ml','piece','serving')),
  kcal numeric not null, protein numeric not null, carbs numeric not null, fat numeric not null,
  created_at timestamptz not null default now());
create index on public.food_log (user_id, log_date);

-- Auto-create profile on signup
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, language)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', coalesce(new.raw_user_meta_data->>'language','ar'))
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, profiles.full_name);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Row Level Security
alter table public.profiles enable row level security;
create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
do $$ declare t text; begin
  foreach t in array array['workout_plans','nutrition_plans','workout_logs','weight_logs','chat_messages','food_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop; end $$;
alter table public.foods enable row level security;
create policy "read global or own foods" on public.foods for select using (owner is null or owner = auth.uid());
create policy "manage own foods" on public.foods for insert with check (owner = auth.uid());
create policy "update own foods" on public.foods for update using (owner = auth.uid());
create policy "delete own foods" on public.foods for delete using (owner = auth.uid());
-- Progress photos: create a PRIVATE storage bucket 'progress-photos' and add a storage policy
-- limiting access to paths that start with auth.uid() (added in Phase 6).
