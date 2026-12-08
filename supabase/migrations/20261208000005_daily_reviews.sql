create table if not exists public.daily_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trading_account_id uuid not null references public.trading_accounts(id) on delete cascade,
  review_date date not null,
  what_went_well text,
  mistakes text,
  psychology_state text,
  plan_for_tomorrow text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (trading_account_id, review_date)
);
create index if not exists daily_reviews_account_date_idx
  on public.daily_reviews(trading_account_id, review_date desc);
alter table public.daily_reviews enable row level security;
drop policy if exists daily_reviews_manage_own on public.daily_reviews;
create policy daily_reviews_manage_own on public.daily_reviews
  for all to authenticated using ((select auth.uid())=user_id)
  with check ((select auth.uid())=user_id);
grant select, insert, update, delete on public.daily_reviews to authenticated;
