alter table public.prop_firm_accounts
  add column if not exists drawdown_type text not null default 'static'
    check (drawdown_type in ('static', 'trailing')),
  add column if not exists drawdown_basis text not null default 'balance'
    check (drawdown_basis in ('balance', 'equity')),
  add column if not exists consistency_rule_percent numeric,
  add column if not exists max_daily_profit_percent numeric,
  add column if not exists min_trading_days integer,
  add column if not exists max_trading_days integer;

alter table public.prop_firm_accounts
  add constraint prop_firm_accounts_consistency_rule_check
    check (consistency_rule_percent is null or consistency_rule_percent between 0 and 100),
  add constraint prop_firm_accounts_max_daily_profit_check
    check (max_daily_profit_percent is null or max_daily_profit_percent >= 0),
  add constraint prop_firm_accounts_min_trading_days_check
    check (min_trading_days is null or min_trading_days >= 0),
  add constraint prop_firm_accounts_max_trading_days_check
    check (max_trading_days is null or max_trading_days >= 0),
  add constraint prop_firm_accounts_trading_days_range_check
    check (min_trading_days is null or max_trading_days is null or max_trading_days >= min_trading_days);
