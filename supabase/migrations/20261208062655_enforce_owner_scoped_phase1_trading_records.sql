-- Enforce that account-scoped Phase 1 records belong to the same owner as their account.
do $$ begin
  if not exists (select 1 from pg_constraint where conname='account_snapshots_owned_account_fk') then
    alter table public.account_snapshots add constraint account_snapshots_owned_account_fk
      foreign key (trading_account_id,user_id) references public.trading_accounts(id,user_id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname='daily_reviews_owned_account_fk') then
    alter table public.daily_reviews add constraint daily_reviews_owned_account_fk
      foreign key (trading_account_id,user_id) references public.trading_accounts(id,user_id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname='psychology_logs_owned_account_fk') then
    alter table public.psychology_logs add constraint psychology_logs_owned_account_fk
      foreign key (trading_account_id,user_id) references public.trading_accounts(id,user_id) on delete cascade;
  end if;
end $$;