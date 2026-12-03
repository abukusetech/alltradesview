create policy subscriptions_admin_update on public.subscriptions
for update to authenticated
using (private.has_role((select auth.uid()),'admin'))
with check (private.has_role((select auth.uid()),'admin'));
