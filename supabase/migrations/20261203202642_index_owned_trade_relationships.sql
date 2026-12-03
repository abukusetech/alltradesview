create index if not exists trades_account_owner_idx on public.trades(trading_account_id,user_id);
create index if not exists trades_workspace_owner_idx on public.trades(testing_workspace_id,user_id);
