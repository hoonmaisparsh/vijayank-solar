create table if not exists public.visits (
  id text primary key,
  name text not null,
  phone text not null,
  email text not null default '',
  address text not null,
  property text not null default '',
  bill text not null default '',
  date date not null,
  message text not null default '',
  status text not null default 'New'
    check (status in ('New', 'Scheduled', 'Completed', 'Cancelled')),
  created timestamptz not null default now()
);

alter table public.visits enable row level security;

grant all on table public.visits to service_role;
