-- =====================================================================
-- Add Email to Profiles & Auto-save on Signup
-- Run in Supabase Dashboard > SQL Editor
-- =====================================================================

-- 1. Add email column to profiles table if it doesn't already exist
alter table public.profiles 
add column if not exists email text;

-- 2. Populate email for existing users from auth.users
update public.profiles p
set email = u.email
from auth.users u
where p.id = u.id and (p.email is null or p.email <> u.email);

-- 3. Create index for fast lookups by email
create index if not exists idx_profiles_email on public.profiles(email);

-- 4. Update the trigger function to automatically insert email on signup
create or replace function public.handle_new_user() 
returns trigger 
language plpgsql 
security definer 
set search_path = public 
as $$
begin
  insert into public.profiles (id, email, full_name, language)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    coalesce(new.raw_user_meta_data->>'language', 'ar')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, profiles.full_name);
  return new;
end $$;

-- 5. Ensure the trigger is active on auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created 
after insert on auth.users 
for each row 
execute function public.handle_new_user();
