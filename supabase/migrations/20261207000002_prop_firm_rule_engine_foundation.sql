-- Add explicit units/bases for rule calculations without changing existing rule values.
alter table public.prop_firm_accounts
  add column if not exists daily_loss_limit_type text not null default 'amount',
  add column if not exists max_loss_limit_type text not null default 'amount',
  add column if not exists trailing_drawdown_amount numeric,
  add column if not exists consistency_basis text not null default 'net_profit';

do $$ begin
  if not exists (select 1 from pg_constraint where conname='prop_firm_daily_loss_type_check') then
    alter table public.prop_firm_accounts add constraint prop_firm_daily_loss_type_check
      check (daily_loss_limit_type in ('amount','percent'));
  end if;
  if not exists (select 1 from pg_constraint where conname='prop_firm_max_loss_type_check') then
    alter table public.prop_firm_accounts add constraint prop_firm_max_loss_type_check
      check (max_loss_limit_type in ('amount','percent'));
  end if;
  if not exists (select 1 from pg_constraint where conname='prop_firm_trailing_drawdown_amount_check') then
    alter table public.prop_firm_accounts add constraint prop_firm_trailing_drawdown_amount_check
      check (trailing_drawdown_amount is null or trailing_drawdown_amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname='prop_firm_consistency_basis_check') then
    alter table public.prop_firm_accounts add constraint prop_firm_consistency_basis_check
      check (consistency_basis in ('net_profit','gross_profit'));
  end if;
end $$;
