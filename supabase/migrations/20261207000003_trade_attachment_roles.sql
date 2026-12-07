alter table public.trade_attachments
  add column if not exists role text not null default 'general',
  add column if not exists caption text,
  add column if not exists sort_order integer not null default 0;

do $$ begin
  if not exists (select 1 from pg_constraint where conname='trade_attachments_role_check') then
    alter table public.trade_attachments add constraint trade_attachments_role_check
      check (role in ('before','during','after','general'));
  end if;
end $$;
create index if not exists trade_attachments_trade_sort_idx
  on public.trade_attachments(trade_id, sort_order, created_at);
