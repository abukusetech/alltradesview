create or replace function private.log_activity_change()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare
  v_row jsonb;
  v_user_id uuid;
  v_resource_id text;
  v_environment text;
begin
  if tg_op='DELETE' then
    v_row:=to_jsonb(old);
  else
    v_row:=to_jsonb(new);
  end if;
  v_user_id:=coalesce(nullif(v_row->>'user_id','')::uuid,nullif(v_row->>'id','')::uuid);
  v_resource_id:=coalesce(v_row->>'id',v_row->>'user_id');
  v_environment:=v_row->>'environment';
  insert into public.activity_logs(user_id,actor_id,action,resource_type,resource_id,details)
  values(v_user_id,auth.uid(),lower(tg_op),tg_table_name,v_resource_id,jsonb_strip_nulls(jsonb_build_object('environment',v_environment)));
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.log_activity_change() from public,anon,authenticated;

create trigger activity_trading_accounts after insert or update or delete on public.trading_accounts for each row execute function private.log_activity_change();
create trigger activity_prop_firm_accounts after insert or update or delete on public.prop_firm_accounts for each row execute function private.log_activity_change();
create trigger activity_testing_workspaces after insert or update or delete on public.testing_workspaces for each row execute function private.log_activity_change();
create trigger activity_trades after insert or update or delete on public.trades for each row execute function private.log_activity_change();
create trigger activity_journals after insert or update or delete on public.journals for each row execute function private.log_activity_change();
create trigger activity_financial_transactions after insert or update or delete on public.financial_transactions for each row execute function private.log_activity_change();
create trigger activity_payouts after insert or update or delete on public.payouts for each row execute function private.log_activity_change();
create trigger activity_certificates after insert or update or delete on public.certificates for each row execute function private.log_activity_change();
create trigger activity_trading_goals after insert or update or delete on public.trading_goals for each row execute function private.log_activity_change();
create trigger activity_support_requests after insert or update or delete on public.support_requests for each row execute function private.log_activity_change();
create trigger activity_user_roles after insert or update or delete on public.user_roles for each row execute function private.log_activity_change();
create trigger activity_subscriptions after insert or update or delete on public.subscriptions for each row execute function private.log_activity_change();
