-- All relational cleanup happens in one database transaction.
create or replace function public.delete_trading_account_records(p_user_id uuid, p_account_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  firm_ids uuid[];
  trade_count integer := 0;
begin
  if p_user_id is null or p_account_id is null then
    raise exception 'User and trading account are required';
  end if;
  if not exists (select 1 from public.trading_accounts where id=p_account_id and user_id=p_user_id) then
    raise exception 'Trading account was not found for this user';
  end if;

  select coalesce(array_agg(id), '{}'::uuid[]) into firm_ids
  from public.prop_firm_accounts
  where trading_account_id=p_account_id and user_id=p_user_id;

  select count(*) into trade_count from public.trades
  where trading_account_id=p_account_id and user_id=p_user_id;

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
  delete from public.journals where user_id=p_user_id and trade_id in (select id from public.trades where user_id=p_user_id and trading_account_id=p_account_id);
  delete from public.financial_transactions where user_id=p_user_id and trading_account_id=p_account_id;
  delete from public.trades where user_id=p_user_id and trading_account_id=p_account_id;
  delete from public.trading_accounts where user_id=p_user_id and id=p_account_id;

  return jsonb_build_object('success', true, 'deleted_trades', trade_count);
end;
$$;
revoke all on function public.delete_trading_account_records(uuid,uuid) from public, anon, authenticated;
grant execute on function public.delete_trading_account_records(uuid,uuid) to service_role;
