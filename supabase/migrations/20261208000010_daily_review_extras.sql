alter table public.daily_reviews
  add column if not exists plan_for_tomorrow text,
  add column if not exists notes text,
  add column if not exists updated_at timestamptz not null default now();
create unique index if not exists daily_reviews_account_review_date_uq
  on public.daily_reviews(trading_account_id, review_date);
drop trigger if exists daily_reviews_set_updated_at on public.daily_reviews;
create trigger daily_reviews_set_updated_at before update on public.daily_reviews
  for each row execute function public.set_updated_at();
