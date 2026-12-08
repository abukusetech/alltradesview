-- Allow the two custom risk controls saved from Prop Firm account registration.
-- Existing rule types remain valid; this only extends the accepted values.
alter table public.prop_firm_rules
  drop constraint if exists prop_firm_rules_rule_type_check;

alter table public.prop_firm_rules
  add constraint prop_firm_rules_rule_type_check
  check (rule_type in (
    'daily_loss',
    'max_loss',
    'profit_target',
    'minimum_days',
    'consistency',
    'trading_days',
    'news_trading',
    'weekend_holding',
    'risk_per_trade',
    'maximum_open_risk',
    'other'
  ));
