drop policy trading_accounts_manage_own on public.trading_accounts;
drop policy trading_accounts_admin_select on public.trading_accounts;
create policy trading_accounts_select_own_or_admin on public.trading_accounts for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy trading_accounts_insert_own on public.trading_accounts for insert to authenticated with check ((select auth.uid())=user_id);
create policy trading_accounts_update_own on public.trading_accounts for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy trading_accounts_delete_own on public.trading_accounts for delete to authenticated using ((select auth.uid())=user_id);

drop policy prop_firm_accounts_manage_own on public.prop_firm_accounts;
drop policy prop_firm_accounts_admin_select on public.prop_firm_accounts;
create policy prop_firm_accounts_select_own_or_admin on public.prop_firm_accounts for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy prop_firm_accounts_insert_own on public.prop_firm_accounts for insert to authenticated with check ((select auth.uid())=user_id);
create policy prop_firm_accounts_update_own on public.prop_firm_accounts for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy prop_firm_accounts_delete_own on public.prop_firm_accounts for delete to authenticated using ((select auth.uid())=user_id);

drop policy testing_workspaces_manage_own on public.testing_workspaces;
drop policy testing_workspaces_admin_select on public.testing_workspaces;
create policy testing_workspaces_select_own_or_admin on public.testing_workspaces for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy testing_workspaces_insert_own on public.testing_workspaces for insert to authenticated with check ((select auth.uid())=user_id);
create policy testing_workspaces_update_own on public.testing_workspaces for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy testing_workspaces_delete_own on public.testing_workspaces for delete to authenticated using ((select auth.uid())=user_id);

drop policy trades_manage_own on public.trades;
drop policy trades_admin_select on public.trades;
create policy trades_select_own_or_admin on public.trades for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy trades_insert_own on public.trades for insert to authenticated with check ((select auth.uid())=user_id);
create policy trades_update_own on public.trades for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy trades_delete_own on public.trades for delete to authenticated using ((select auth.uid())=user_id);

drop policy journals_manage_own on public.journals;
drop policy journals_admin_select on public.journals;
create policy journals_select_own_or_admin on public.journals for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy journals_insert_own on public.journals for insert to authenticated with check ((select auth.uid())=user_id);
create policy journals_update_own on public.journals for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy journals_delete_own on public.journals for delete to authenticated using ((select auth.uid())=user_id);

drop policy financial_transactions_manage_own on public.financial_transactions;
drop policy financial_transactions_admin_select on public.financial_transactions;
create policy financial_transactions_select_own_or_admin on public.financial_transactions for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy financial_transactions_insert_own on public.financial_transactions for insert to authenticated with check ((select auth.uid())=user_id);
create policy financial_transactions_update_own on public.financial_transactions for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy financial_transactions_delete_own on public.financial_transactions for delete to authenticated using ((select auth.uid())=user_id);

drop policy payouts_manage_own on public.payouts;
drop policy payouts_admin_select on public.payouts;
create policy payouts_select_own_or_admin on public.payouts for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy payouts_insert_own on public.payouts for insert to authenticated with check ((select auth.uid())=user_id);
create policy payouts_update_own on public.payouts for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy payouts_delete_own on public.payouts for delete to authenticated using ((select auth.uid())=user_id);

drop policy certificates_manage_own on public.certificates;
drop policy certificates_admin_select on public.certificates;
create policy certificates_select_own_or_admin on public.certificates for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy certificates_insert_own on public.certificates for insert to authenticated with check ((select auth.uid())=user_id);
create policy certificates_update_own on public.certificates for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy certificates_delete_own on public.certificates for delete to authenticated using ((select auth.uid())=user_id);

drop policy trading_goals_manage_own on public.trading_goals;
drop policy trading_goals_admin_select on public.trading_goals;
create policy trading_goals_select_own_or_admin on public.trading_goals for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy trading_goals_insert_own on public.trading_goals for insert to authenticated with check ((select auth.uid())=user_id);
create policy trading_goals_update_own on public.trading_goals for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy trading_goals_delete_own on public.trading_goals for delete to authenticated using ((select auth.uid())=user_id);

drop policy user_preferences_manage_own on public.user_preferences;
drop policy user_preferences_admin_select on public.user_preferences;
create policy user_preferences_select_own_or_admin on public.user_preferences for select to authenticated using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy user_preferences_insert_own on public.user_preferences for insert to authenticated with check ((select auth.uid())=user_id);
create policy user_preferences_update_own on public.user_preferences for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy user_preferences_delete_own on public.user_preferences for delete to authenticated using ((select auth.uid())=user_id);

drop policy profiles_select_own on public.profiles;
drop policy profiles_admin_select on public.profiles;
create policy profiles_select_own_or_admin on public.profiles for select to authenticated using ((select auth.uid())=id or private.has_role((select auth.uid()),'admin'));

create index if not exists user_roles_assigned_by_idx on public.user_roles(assigned_by);
create index if not exists system_settings_updated_by_idx on public.system_settings(updated_by);
create index if not exists activity_logs_actor_idx on public.activity_logs(actor_id);
