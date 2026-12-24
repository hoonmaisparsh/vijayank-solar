create table if not exists public.visits (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null,
  email text not null default '',
  address text not null,
  property text not null default 'Home',
  bill text not null default '',
  date date not null,
  message text not null default '',
  status text not null default 'New' check (status in ('New', 'Scheduled', 'Completed', 'Cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists visits_status_date_idx on public.visits (status, date);

alter table public.visits enable row level security;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

revoke all on table public.admin_users from anon, authenticated;
grant select on table public.admin_users to authenticated;

drop policy if exists "admins can read own membership" on public.admin_users;
create policy "admins can read own membership"
  on public.admin_users
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.visits from anon, authenticated;
grant insert on table public.visits to anon, authenticated;
grant select, update, delete on table public.visits to authenticated;

drop policy if exists "anyone can submit a visit request" on public.visits;
create policy "anyone can submit a visit request"
  on public.visits
  for insert
  to anon, authenticated
  with check (
    status = 'New'
    and char_length(trim(name)) between 1 and 300
    and trim(phone) ~ '^[+\d][\d\s-]{7,}$'
    and char_length(trim(address)) between 1 and 300
  );

drop policy if exists "admins can view all visits" on public.visits;
create policy "admins can view all visits"
  on public.visits
  for select
  to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

drop policy if exists "admins can update visits" on public.visits;
create policy "admins can update visits"
  on public.visits
  for update
  to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
    and status in ('New', 'Scheduled', 'Completed', 'Cancelled')
  );

drop policy if exists "admins can delete visits" on public.visits;
create policy "admins can delete visits"
  on public.visits
  for delete
  to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
