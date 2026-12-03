alter table public.trades
 add column if not exists plan_followed boolean,
 add column if not exists emotion_tag text,
 add column if not exists before_chart_url text,
 add column if not exists after_chart_url text,
 add column if not exists review_notes text,
 add column if not exists duration_hours numeric(14,4),
 add column if not exists risk_pips numeric(20,6),
 add column if not exists net_pips numeric(20,6),
 add column if not exists planned_rr numeric(14,6),
 add column if not exists realized_r numeric(14,6),
 add column if not exists outcome text,
 add column if not exists account_balance_after numeric(20,8);

alter table public.trades
 add constraint trades_outcome_check
 check (outcome is null or outcome in ('Win','Loss','Breakeven')) not valid;

alter table public.trades validate constraint trades_outcome_check;

comment on column public.trades.gross_pnl is 'Broker-reported gross P&L entered manually; not recalculated by the app.';
comment on column public.trades.commission is 'Commission and fees entered manually.';
comment on column public.trades.swap is 'Swap entered manually.';
comment on column public.trades.net_pnl is 'Calculated as gross_pnl minus commission and swap.';
comment on column public.trades.duration_hours is 'Calculated from opened_at and closed_at.';
comment on column public.trades.risk_pips is 'Calculated from entry_price and stop_loss using the instrument pip convention.';
comment on column public.trades.net_pips is 'Calculated from entry_price, exit_price and direction.';
comment on column public.trades.planned_rr is 'Calculated from entry_price, stop_loss and take_profit.';
comment on column public.trades.realized_r is 'Calculated from net_pnl and risk_amount.';
comment on column public.trades.account_balance_after is 'Calculated snapshot of starting balance, prior net P&L, cash movements and this trade net P&L.';
