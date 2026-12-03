# Initial administrator setup

The application does not allow users to grant themselves roles. The public client has no INSERT, UPDATE or DELETE policy on public.user_roles.

After the intended administrator has registered and verified their account:

1. Open Supabase Dashboard → Authentication → Users and copy the exact user UUID.
2. Open SQL Editor using an owner-level trusted session.
3. Run the statement below with that UUID substituted.

```sql
insert into public.user_roles (user_id, role)
values ('REPLACE-WITH-AUTH-USER-UUID', 'admin')
on conflict (user_id, role) do nothing;
```

Do not expose the database owner or service-role credentials in the frontend. Remove administrator access by deleting the corresponding admin row from public.user_roles using a trusted owner-level session.

The private.has_role function is used by RLS policies. The user_roles table itself is not writable by authenticated clients.
