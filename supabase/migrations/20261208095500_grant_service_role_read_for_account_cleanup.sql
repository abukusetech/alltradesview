-- The account-deletion Edge Function uses the service role for owner-scoped reads,
-- then delegates transactional deletion to delete_trading_account_records.
grant select on table
  public.trading_accounts,
  public.prop_firm_accounts,
  public.trades,
  public.journals,
  public.trade_attachments,
  public.certificates
to service_role;
