-- Admins live in their own table. Adding or removing an admin is a plain
-- insert/delete, and nobody can change it through the public API.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- RLS on with no policies = the API can't read or write this table at all.
-- Admin rows are managed with the service role or the SQL editor.
alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;

-- Use this in RLS policies and RPC calls. security definer lets it read the
-- locked table, and the empty search_path stops schema-shadowing tricks.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
