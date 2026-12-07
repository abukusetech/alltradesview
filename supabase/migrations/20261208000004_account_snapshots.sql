-- Compatibility/reconciliation migration: safe if the Phase 1 snapshot table already exists.
create table if not exists public.account_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trading_account_id uuid not null references public.trading_accounts(id) on delete cascade,
  snapshot_date date not null,
  balance numeric(20,8) not null check (balance >= 0),
  equity numeric(20,8) not null check (equity >= 0),
  recorded_at timestamptz not null default now(),
  notes text
);
create index if not exists account_snapshots_account_recorded_idx
  on public.account_snapshots(trading_account_id, recorded_at desc);
alter table public.account_snapshots enable row level security;
drop policy if exists account_snapshots_manage_own on public.account_snapshots;
create policy account_snapshots_manage_own on public.account_snapshots
  for all to authenticated using ((select auth.uid())=user_id)
  with check ((select auth.uid())=user_id);
grant select, insert, update, delete on public.account_snapshots to authenticated;
