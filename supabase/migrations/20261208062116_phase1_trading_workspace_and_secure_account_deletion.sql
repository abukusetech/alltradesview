-- Reconcile the Phase 1 trading workspace schema with the existing production database.
-- Additive only: preserve all existing trading accounts, trades, screenshots and financial records.

alter table public.prop_firm_accounts
  add column if not exists daily_loss_limit_type text not null default 'percent',
  add column if not exists max_loss_limit_type text not null default 'percent',
  add column if not exists trailing_drawdown_amount numeric,
  add column if not exists consistency_basis text not null default 'net_profit';
alter table public.prop_firm_accounts
  alter column daily_loss_limit_type set default 'percent',
  alter column max_loss_limit_type set default 'percent';
update public.prop_firm_accounts
set daily_loss_limit_type='percent',max_loss_limit_type='percent',
    consistency_basis=coalesce(consistency_basis,'net_profit')
where daily_loss_limit_type is null or max_loss_limit_type is null or consistency_basis is null;

do $$ begin
  if not exists (select 1 from pg_constraint where conname='prop_firm_daily_loss_type_check') then
    alter table public.prop_firm_accounts add constraint prop_firm_daily_loss_type_check check (daily_loss_limit_type in ('amount','percent'));
  end if;
  if not exists (select 1 from pg_constraint where conname='prop_firm_max_loss_type_check') then
    alter table public.prop_firm_accounts add constraint prop_firm_max_loss_type_check check (max_loss_limit_type in ('amount','percent'));
  end if;
  if not exists (select 1 from pg_constraint where conname='prop_firm_trailing_drawdown_amount_check') then
    alter table public.prop_firm_accounts add constraint prop_firm_trailing_drawdown_amount_check check (trailing_drawdown_amount is null or trailing_drawdown_amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname='prop_firm_consistency_basis_check') then
    alter table public.prop_firm_accounts add constraint prop_firm_consistency_basis_check check (consistency_basis in ('net_profit','gross_profit'));
  end if;
end $$;

alter table public.account_snapshots add column if not exists notes text;
alter table public.daily_reviews add column if not exists plan_for_tomorrow text, add column if not exists notes text;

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
create index if not exists psychology_logs_owner_date_idx on public.psychology_logs(user_id,log_date desc);
create index if not exists psychology_logs_account_date_idx on public.psychology_logs(trading_account_id,log_date desc);
alter table public.psychology_logs enable row level security;
drop policy if exists psychology_logs_manage_own on public.psychology_logs;
create policy psychology_logs_manage_own on public.psychology_logs for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant select,insert,update,delete on public.psychology_logs to authenticated;

-- Preserve any legacy psychology records when moving them into the new logger.
insert into public.psychology_logs(id,user_id,trading_account_id,environment,log_date,emotion,notes,created_at)
select old.id,old.user_id,old.trading_account_id,account.environment,old.journal_date,
       coalesce(nullif(trim(old.psychology_state),''),'unspecified'),old.notes,old.created_at
from public.trading_journal_psychology old
join public.trading_accounts account on account.id=old.trading_account_id and account.user_id=old.user_id
on conflict(id) do nothing;

create or replace function public.delete_trading_account_records(p_user_id uuid,p_account_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare firm_ids uuid[]; trade_count integer:=0; journal_count integer:=0;
begin
  if p_user_id is null or p_account_id is null then raise exception 'User and trading account are required'; end if;
  if not exists(select 1 from public.trading_accounts where id=p_account_id and user_id=p_user_id) then
    raise exception 'Trading account was not found for this user';
  end if;
  select coalesce(array_agg(id),'{}'::uuid[]) into firm_ids from public.prop_firm_accounts
    where trading_account_id=p_account_id and user_id=p_user_id;
  select count(*) into trade_count from public.trades where trading_account_id=p_account_id and user_id=p_user_id;
  select count(*) into journal_count from public.journals where user_id=p_user_id and trade_id in
    (select id from public.trades where trading_account_id=p_account_id and user_id=p_user_id);
  if cardinality(firm_ids)>0 then
    delete from public.certificates where user_id=p_user_id and prop_firm_account_id=any(firm_ids);
    delete from public.payouts where user_id=p_user_id and prop_firm_account_id=any(firm_ids);
    delete from public.prop_firm_challenges where user_id=p_user_id and prop_firm_account_id=any(firm_ids);
    delete from public.prop_firm_rules where user_id=p_user_id and prop_firm_account_id=any(firm_ids);
    delete from public.prop_firm_accounts where user_id=p_user_id and id=any(firm_ids);
  end if;
  delete from public.account_snapshots where user_id=p_user_id and trading_account_id=p_account_id;
  delete from public.daily_reviews where user_id=p_user_id and trading_account_id=p_account_id;
  delete from public.psychology_logs where user_id=p_user_id and trading_account_id=p_account_id;
  delete from public.trading_journal_psychology where user_id=p_user_id and trading_account_id=p_account_id;
  delete from public.financial_transactions where user_id=p_user_id and trading_account_id=p_account_id;
  delete from public.journals where user_id=p_user_id and trade_id in
    (select id from public.trades where trading_account_id=p_account_id and user_id=p_user_id);
  delete from public.trades where user_id=p_user_id and trading_account_id=p_account_id;
  delete from public.trading_accounts where user_id=p_user_id and id=p_account_id;
  return jsonb_build_object('success',true,'deleted_trades',trade_count,'deleted_trade_journals',journal_count);
end;
$$;
revoke all on function public.delete_trading_account_records(uuid,uuid) from public,anon,authenticated;
grant execute on function public.delete_trading_account_records(uuid,uuid) to service_role;
