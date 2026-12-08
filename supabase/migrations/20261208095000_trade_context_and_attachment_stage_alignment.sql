-- Add structured market context to each trade and align evidence stages with the journal UI.
alter table public.trades add column if not exists trade_context jsonb not null default '{}'::jsonb;

-- Preserve every existing attachment while translating legacy stage labels.
alter table public.trade_attachments drop constraint if exists trade_attachments_role_check;
update public.trade_attachments
set role = case
  when role in ('general','before','during','after') then role
  when role in ('pre-entry','entry','before-entry') then 'before'
  when role in ('management','during-trade') then 'during'
  when role in ('exit','post-trade','after-exit') then 'after'
  else 'general'
end
where role is distinct from case
  when role in ('general','before','during','after') then role
  when role in ('pre-entry','entry','before-entry') then 'before'
  when role in ('management','during-trade') then 'during'
  when role in ('exit','post-trade','after-exit') then 'after'
  else 'general'
end;
alter table public.trade_attachments
  add constraint trade_attachments_role_check
  check (role is null or role in ('general','before','during','after'));
