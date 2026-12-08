-- Align default rule units with the existing Prop Firms form, which records these values as percentages.
alter table public.prop_firm_accounts
  alter column daily_loss_limit_type set default 'percent',
  alter column max_loss_limit_type set default 'percent';
update public.prop_firm_accounts
set daily_loss_limit_type='percent', max_loss_limit_type='percent'
where daily_loss_limit_type='amount' and max_loss_limit_type='amount';
