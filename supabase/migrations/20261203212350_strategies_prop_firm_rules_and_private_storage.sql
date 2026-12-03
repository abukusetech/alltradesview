create table public.trading_strategies (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 environment public.trading_environment not null,
 name text not null check(length(trim(name)) between 1 and 120),
 description text,
 entry_rules text,
 exit_rules text,
 risk_rules text,
 is_archived boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(id,user_id,environment)
);

create table public.prop_firm_rules (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 prop_firm_account_id uuid not null,
 rule_name text not null,
 rule_type text not null check(rule_type in ('daily_loss','max_loss','profit_target','minimum_days','consistency','trading_days','news_trading','weekend_holding','other')),
 threshold_value numeric,
 threshold_unit text,
 description text,
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 foreign key(prop_firm_account_id,user_id) references public.prop_firm_accounts(id,user_id) on delete cascade
);

create table public.prop_firm_challenges (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 prop_firm_account_id uuid not null,
 phase_name text not null,
 status text not null default 'not_started' check(status in ('not_started','in_progress','passed','failed','funded')),
 started_at date,
 completed_at date,
 starting_balance numeric not null check(starting_balance>=0),
 current_balance numeric,
 profit_target numeric,
 daily_drawdown_limit numeric,
 overall_drawdown_limit numeric,
 notes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 foreign key(prop_firm_account_id,user_id) references public.prop_firm_accounts(id,user_id) on delete cascade
);

create table public.activity_events (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 event_type text not null,
 entity_type text,
 entity_id uuid,
 summary text not null,
 metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

create index strategies_user_environment_idx on public.trading_strategies(user_id,environment);
create unique index trading_strategies_id_user_id_environment_key on public.trading_strategies(id,user_id,environment);
create index activity_events_user_created_idx on public.activity_events(user_id,created_at desc);

create trigger strategies_set_updated_at before update on public.trading_strategies for each row execute function public.set_updated_at();
create trigger prop_firm_rules_set_updated_at before update on public.prop_firm_rules for each row execute function public.set_updated_at();
create trigger prop_firm_challenges_set_updated_at before update on public.prop_firm_challenges for each row execute function public.set_updated_at();

alter table public.trading_strategies enable row level security;
alter table public.prop_firm_rules enable row level security;
alter table public.prop_firm_challenges enable row level security;
alter table public.activity_events enable row level security;

create policy trading_strategies_manage_own on public.trading_strategies for all to authenticated
using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy prop_firm_rules_manage_own on public.prop_firm_rules for all to authenticated
using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy prop_firm_challenges_manage_own on public.prop_firm_challenges for all to authenticated
using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy activity_events_select_own on public.activity_events for select to authenticated
using((select auth.uid())=user_id);
create policy activity_events_insert_own on public.activity_events for insert to authenticated
with check((select auth.uid())=user_id);

grant select,insert,update,delete on public.trading_strategies,public.prop_firm_rules,public.prop_firm_challenges to authenticated;
grant select,insert on public.activity_events to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('private-user-files','private-user-files',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;

create policy private_user_files_select_own on storage.objects for select to authenticated
using(bucket_id='private-user-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy private_user_files_insert_own on storage.objects for insert to authenticated
with check(bucket_id='private-user-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy private_user_files_update_own on storage.objects for update to authenticated
using(bucket_id='private-user-files' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check(bucket_id='private-user-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy private_user_files_delete_own on storage.objects for delete to authenticated
using(bucket_id='private-user-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
