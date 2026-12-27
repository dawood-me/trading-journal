-- TradePulse — Trading Journal by DevServices — PostgreSQL / Supabase schema
-- One database shared by desktop (Electron), web (PWA) and Android (Capacitor).
-- Every row carries user_id (RLS-ready) + updated_at + deleted_at (soft delete)
-- so offline clients can sync with last-write-wins conflict resolution.

create extension if not exists pgcrypto;

-- Profile mirrors auth.users on Supabase; standalone Postgres keeps its own row.
create table if not exists public.profiles (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null,
  display_name  text not null default 'Dawood',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.trades (
  id            uuid primary key,                -- client-generated UUID (offline-safe)
  user_id       uuid not null references public.profiles(id) on delete cascade,
  symbol        text not null,
  market        text not null default 'Forex'
                check (market in ('Forex','Crypto','Commodities','PSX','Indices','Stocks')),
  direction     text not null check (direction in ('LONG','SHORT')),
  status        text not null default 'CLOSED' check (status in ('OPEN','CLOSED')),
  open_time     timestamptz,
  close_time    timestamptz,
  lot           numeric(12,4),
  entry         numeric(18,6),
  exit          numeric(18,6),
  sl            numeric(18,6),
  tp            numeric(18,6),
  pnl           numeric(14,2),
  pnl_manual    boolean not null default false,
  setup         text default '',
  timeframe     text default '',
  emotion       text default '',
  rating        smallint not null default 0 check (rating between 0 and 5),
  explanation   text default '',
  doubts        text default '',
  mistakes      text default '',
  lessons       text default '',
  tags          text default '',
  screenshot    text,                            -- data URL today; storage URL later
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz                      -- soft delete for sync
);
create index if not exists trades_user_open_idx   on public.trades (user_id, open_time desc) where deleted_at is null;
create index if not exists trades_user_market_idx on public.trades (user_id, market)         where deleted_at is null;
create index if not exists trades_user_symbol_idx on public.trades (user_id, symbol)         where deleted_at is null;
create index if not exists trades_sync_idx        on public.trades (user_id, updated_at);

create table if not exists public.daily_reviews (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  review_date date not null,
  reflection  text default '',
  goals       text default '',
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  primary key (user_id, review_date)
);

create table if not exists public.sessions (
  user_id      uuid not null references public.profiles(id) on delete cascade,
  session_date date not null,
  seconds      integer not null default 0 check (seconds >= 0),
  updated_at   timestamptz not null default now(),
  primary key (user_id, session_date)
);

create table if not exists public.settings (
  user_id          uuid primary key references public.profiles(id) on delete cascade,
  starting_balance numeric(14,2) not null default 5000,
  currency         text not null default '$',
  default_risk_pct numeric(6,3) not null default 1,
  leverage         integer not null default 100,
  trader_name      text not null default 'Dawood',
  updated_at       timestamptz not null default now()
);

-- Keep updated_at honest on every write.
create or replace function public.touch_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

do $$
declare t text;
begin
  foreach t in array array['profiles','trades','daily_reviews','sessions','settings'] loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format('create trigger %I_touch before update on public.%I
                    for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- Row Level Security (Supabase): each user sees only their own rows.
alter table public.profiles      enable row level security;
alter table public.trades        enable row level security;
alter table public.daily_reviews enable row level security;
alter table public.sessions      enable row level security;
alter table public.settings      enable row level security;

create policy "own profile"  on public.profiles      for all using (auth.uid() = id)      with check (auth.uid() = id);
create policy "own trades"   on public.trades        for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own reviews"  on public.daily_reviews for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own sessions" on public.sessions      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own settings" on public.settings      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
