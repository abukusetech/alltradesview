alter table public.trading_accounts add constraint trading_accounts_id_user_environment_unique unique(id,user_id,environment);
alter table public.testing_workspaces add constraint testing_workspaces_id_user_environment_unique unique(id,user_id,environment);
alter table public.trades add constraint trades_id_user_environment_unique unique(id,user_id,environment);

alter table public.prop_firm_accounts add column trading_account_environment public.trading_environment not null default 'prop_firm'
check(trading_account_environment='prop_firm');
alter table public.prop_firm_accounts drop constraint prop_firm_account_owned_account_fk;
alter table public.prop_firm_accounts add constraint prop_firm_account_owned_prop_account_fk
foreign key(trading_account_id,user_id,trading_account_environment)
references public.trading_accounts(id,user_id,environment) on delete restrict;

alter table public.trades drop constraint trades_owned_account_fk;
alter table public.trades add constraint trades_owned_environment_account_fk
foreign key(trading_account_id,user_id,environment)
references public.trading_accounts(id,user_id,environment) on delete restrict;
alter table public.trades drop constraint trades_owned_workspace_fk;
alter table public.trades add constraint trades_owned_environment_workspace_fk
foreign key(testing_workspace_id,user_id,environment)
references public.testing_workspaces(id,user_id,environment) on delete restrict;

alter table public.journals drop constraint journals_owned_trade_fk;
alter table public.journals add constraint journals_owned_environment_trade_fk
foreign key(trade_id,user_id,environment)
references public.trades(id,user_id,environment) on delete set null (trade_id);

create index trading_accounts_owner_environment_idx on public.trading_accounts(id,user_id,environment);
create index testing_workspaces_owner_environment_idx on public.testing_workspaces(id,user_id,environment);
create index trades_owner_environment_idx on public.trades(id,user_id,environment);
