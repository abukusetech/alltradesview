create index prop_firm_rules_user_idx on public.prop_firm_rules(user_id);
create index prop_firm_rules_account_user_idx on public.prop_firm_rules(prop_firm_account_id,user_id);
create index prop_firm_challenges_user_idx on public.prop_firm_challenges(user_id);
create index prop_firm_challenges_account_user_idx on public.prop_firm_challenges(prop_firm_account_id,user_id);
