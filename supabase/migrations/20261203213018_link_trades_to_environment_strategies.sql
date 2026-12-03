alter table public.trades add column strategy_id uuid;
alter table public.trades add constraint trades_owned_strategy_fk
foreign key (strategy_id,user_id,environment)
references public.trading_strategies(id,user_id,environment)
on delete set null (strategy_id);
create index trades_strategy_owner_environment_idx on public.trades(strategy_id,user_id,environment);
