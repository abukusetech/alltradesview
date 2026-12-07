create table if not exists public.psychology_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trading_account_id uuid references public.trading_accounts(id) on delete cascade,
  environment public.trading_environment not null,
  log_date date not null default current_date,
  emotion text not null,
  confidence_score smallint check (confidence_score between 1 and 10),
  discipline_score smallint check (discipline_score between 1 and 10),
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists psychology_logs_owner_date_idx
  on public.psychology_logs(user_id, log_date desc);
create index if not exists psychology_logs_account_date_idx
  on public.psychology_logs(trading_account_id, log_date desc);
alter table public.psychology_logs enable row level security;
drop policy if exists psychology_logs_manage_own on public.psychology_logs;
create policy psychology_logs_manage_own on public.psychology_logs
  for all to authenticated using ((select auth.uid())=user_id)
  with check ((select auth.uid())=user_id);
grant select, insert, update, delete on public.psychology_logs to authenticated;
