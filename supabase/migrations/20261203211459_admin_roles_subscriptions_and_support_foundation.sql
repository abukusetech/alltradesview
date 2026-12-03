create type public.app_role as enum ('admin','member');

create table public.user_roles (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 role public.app_role not null default 'member',
 assigned_at timestamptz not null default now(),
 assigned_by uuid references auth.users(id) on delete set null,
 unique(user_id,role)
);

create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

create or replace function private.has_role(_user_id uuid,_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path=''
as $$
 select exists(select 1 from public.user_roles where user_id=_user_id and role=_role);
$$;
revoke all on function private.has_role(uuid,public.app_role) from public,anon;
grant execute on function private.has_role(uuid,public.app_role) to authenticated;

create table public.subscriptions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null unique references auth.users(id) on delete cascade,
 plan_key text not null default 'free',
 status text not null default 'inactive' check(status in ('trialing','active','past_due','cancelled','inactive')),
 billing_provider text,
 provider_customer_id text,
 provider_subscription_id text,
 current_period_start timestamptz,
 current_period_end timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table public.system_settings (
 id uuid primary key default gen_random_uuid(),
 setting_key text not null unique,
 setting_value jsonb not null default '{}'::jsonb,
 updated_by uuid references auth.users(id) on delete set null,
 updated_at timestamptz not null default now()
);

create table public.support_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 subject text not null check(length(trim(subject)) between 1 and 180),
 message text not null check(length(trim(message)) between 1 and 10000),
 status text not null default 'open' check(status in ('open','in_progress','waiting_on_user','resolved','closed')),
 priority text not null default 'normal' check(priority in ('low','normal','high','urgent')),
 admin_notes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table public.activity_logs (
 id uuid primary key default gen_random_uuid(),
 user_id uuid references auth.users(id) on delete set null,
 actor_id uuid references auth.users(id) on delete set null,
 action text not null,
 resource_type text,
 resource_id text,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

create index user_roles_user_idx on public.user_roles(user_id);
create index support_requests_user_status_idx on public.support_requests(user_id,status,created_at desc);
create index support_requests_status_created_idx on public.support_requests(status,created_at desc);
create index activity_logs_user_created_idx on public.activity_logs(user_id,created_at desc);
create index subscriptions_status_idx on public.subscriptions(status);

create trigger subscriptions_set_updated_at before update on public.subscriptions for each row execute function public.set_updated_at();
create trigger support_requests_set_updated_at before update on public.support_requests for each row execute function public.set_updated_at();
create trigger system_settings_set_updated_at before update on public.system_settings for each row execute function public.set_updated_at();

alter table public.user_roles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.system_settings enable row level security;
alter table public.support_requests enable row level security;
alter table public.activity_logs enable row level security;

create policy user_roles_select_own_or_admin on public.user_roles
for select to authenticated
using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));

create policy profiles_admin_select on public.profiles
for select to authenticated
using (private.has_role((select auth.uid()),'admin'));

create policy subscriptions_select_own_or_admin on public.subscriptions
for select to authenticated
using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));

create policy system_settings_admin_manage on public.system_settings
for all to authenticated
using (private.has_role((select auth.uid()),'admin'))
with check (private.has_role((select auth.uid()),'admin'));

create policy support_requests_select_own_or_admin on public.support_requests
for select to authenticated
using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));
create policy support_requests_insert_own on public.support_requests
for insert to authenticated
with check ((select auth.uid())=user_id);
create policy support_requests_admin_update on public.support_requests
for update to authenticated
using (private.has_role((select auth.uid()),'admin'))
with check (private.has_role((select auth.uid()),'admin'));

create policy activity_logs_select_own_or_admin on public.activity_logs
for select to authenticated
using ((select auth.uid())=user_id or private.has_role((select auth.uid()),'admin'));

create policy trading_accounts_admin_select on public.trading_accounts for select to authenticated
using (private.has_role((select auth.uid()),'admin'));
create policy prop_firm_accounts_admin_select on public.prop_firm_accounts for select to authenticated
using (private.has_role((select auth.uid()),'admin'));
create policy testing_workspaces_admin_select on public.testing_workspaces for select to authenticated
using (private.has_role((select auth.uid()),'admin'));
create policy trades_admin_select on public.trades for select to authenticated
using (private.has_role((select auth.uid()),'admin'));
create policy journals_admin_select on public.journals for select to authenticated
using (private.has_role((select auth.uid()),'admin'));
create policy financial_transactions_admin_select on public.financial_transactions for select to authenticated
using (private.has_role((select auth.uid()),'admin'));
create policy payouts_admin_select on public.payouts for select to authenticated
using (private.has_role((select auth.uid()),'admin'));
create policy certificates_admin_select on public.certificates for select to authenticated
using (private.has_role((select auth.uid()),'admin'));
create policy trading_goals_admin_select on public.trading_goals for select to authenticated
using (private.has_role((select auth.uid()),'admin'));
create policy user_preferences_admin_select on public.user_preferences for select to authenticated
using (private.has_role((select auth.uid()),'admin'));

grant select on public.user_roles,public.subscriptions,public.support_requests,public.activity_logs to authenticated;
grant select,insert,update,delete on public.system_settings to authenticated;
grant insert on public.support_requests to authenticated;
