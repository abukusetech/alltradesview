create extension if not exists pgcrypto;
create type public.trading_environment as enum ('personal','prop_firm','backtesting','forward_testing');
create type public.trade_status as enum ('open','closed','cancelled');
create type public.trade_direction as enum ('long','short');
create type public.payout_status as enum ('pending','approved','rejected','paid');

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text, avatar_path text, timezone text not null default 'UTC',
 base_currency text not null default 'USD' check(char_length(base_currency)=3),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.trading_accounts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 environment public.trading_environment not null check(environment in ('personal','prop_firm')),
 name text not null check(length(trim(name)) between 1 and 100), broker text, account_number_masked text,
 currency text not null default 'USD' check(char_length(currency)=3),
 initial_balance numeric(20,8) not null default 0 check(initial_balance>=0),
 is_default boolean not null default false, is_archived boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index trading_accounts_one_default_per_environment on public.trading_accounts(user_id,environment) where is_default and not is_archived;
create table public.prop_firm_accounts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 trading_account_id uuid references public.trading_accounts(id) on delete set null,
 firm_name text not null, program_name text, account_size numeric(20,8) not null check(account_size>0),
 currency text not null default 'USD' check(char_length(currency)=3), phase text, start_date date, end_date date,
 profit_target numeric(12,6), daily_loss_limit numeric(12,6), max_loss_limit numeric(12,6), notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.testing_workspaces (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 environment public.trading_environment not null check(environment in ('backtesting','forward_testing')),
 name text not null check(length(trim(name)) between 1 and 100), instrument text, strategy_name text,
 start_date date, end_date date, starting_balance numeric(20,8) not null default 0 check(starting_balance>=0),
 currency text not null default 'USD' check(char_length(currency)=3), notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.trades (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 environment public.trading_environment not null, trading_account_id uuid references public.trading_accounts(id) on delete restrict,
 testing_workspace_id uuid references public.testing_workspaces(id) on delete restrict,
 symbol text not null, direction public.trade_direction not null, status public.trade_status not null default 'closed',
 opened_at timestamptz not null, closed_at timestamptz, entry_price numeric(24,10) not null check(entry_price>0),
 exit_price numeric(24,10), stop_loss numeric(24,10), take_profit numeric(24,10),
 volume_lots numeric(20,8) not null check(volume_lots>0), risk_amount numeric(20,8), risk_percent numeric(12,6),
 gross_pnl numeric(20,8), commission numeric(20,8) not null default 0, swap numeric(20,8) not null default 0,
 net_pnl numeric(20,8), r_multiple numeric(14,6), setup_name text, session_name text,
 mistakes text[] not null default '{}', lessons_learned text, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint trade_environment_reference_check check(
  (environment in ('personal','prop_firm') and trading_account_id is not null and testing_workspace_id is null)
  or (environment in ('backtesting','forward_testing') and testing_workspace_id is not null and trading_account_id is null)
 ),
 constraint trade_close_time_check check(closed_at is null or closed_at>=opened_at),
 constraint trade_status_exit_check check(status<>'closed' or (closed_at is not null and exit_price is not null))
);
create table public.journals (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 environment public.trading_environment not null, trade_id uuid references public.trades(id) on delete set null,
 title text not null check(length(trim(title)) between 1 and 180), content text not null default '',
 mood text, confidence_score smallint check(confidence_score between 1 and 10),
 discipline_score smallint check(discipline_score between 1 and 10),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.trade_attachments (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 trade_id uuid references public.trades(id) on delete cascade, journal_id uuid references public.journals(id) on delete cascade,
 storage_path text not null, file_name text not null, content_type text, file_size_bytes bigint check(file_size_bytes>0),
 created_at timestamptz not null default now(),
 constraint attachment_parent_check check((trade_id is not null and journal_id is null) or (trade_id is null and journal_id is not null))
);
create table public.financial_transactions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 trading_account_id uuid references public.trading_accounts(id) on delete set null,
 transaction_type text not null check(transaction_type in ('deposit','withdrawal','fee','commission','other_income','other_expense')),
 amount numeric(20,8) not null check(amount>=0), currency text not null default 'USD' check(char_length(currency)=3),
 occurred_at timestamptz not null, description text, created_at timestamptz not null default now()
);
create table public.payouts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 prop_firm_account_id uuid references public.prop_firm_accounts(id) on delete set null,
 amount numeric(20,8) not null check(amount>0), currency text not null default 'USD' check(char_length(currency)=3),
 status public.payout_status not null default 'pending', requested_at timestamptz not null default now(),
 paid_at timestamptz, reference text, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.certificates (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 prop_firm_account_id uuid references public.prop_firm_accounts(id) on delete set null,
 title text not null, issuer text, issued_at date, storage_path text, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.trading_goals (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 environment public.trading_environment, title text not null, metric text not null, target_value numeric(20,8) not null,
 starts_on date, ends_on date, is_completed boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.user_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 default_risk_percent numeric(8,4) check(default_risk_percent>0 and default_risk_percent<=100),
 default_lot_size numeric(20,8) check(default_lot_size>0), preferred_session text,
 theme text not null default 'system' check(theme in ('light','dark','system')),
 notifications_enabled boolean not null default true, updated_at timestamptz not null default now()
);

create index trades_user_environment_opened_idx on public.trades(user_id,environment,opened_at desc);
create index trades_account_idx on public.trades(trading_account_id,opened_at desc);
create index trades_testing_workspace_idx on public.trades(testing_workspace_id,opened_at desc);
create index journals_user_environment_created_idx on public.journals(user_id,environment,created_at desc);
create index financial_transactions_user_date_idx on public.financial_transactions(user_id,occurred_at desc);
create index payouts_user_status_idx on public.payouts(user_id,status);
create index attachments_user_idx on public.trade_attachments(user_id);

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end; $$;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger trading_accounts_set_updated_at before update on public.trading_accounts for each row execute function public.set_updated_at();
create trigger prop_firm_accounts_set_updated_at before update on public.prop_firm_accounts for each row execute function public.set_updated_at();
create trigger testing_workspaces_set_updated_at before update on public.testing_workspaces for each row execute function public.set_updated_at();
create trigger trades_set_updated_at before update on public.trades for each row execute function public.set_updated_at();
create trigger journals_set_updated_at before update on public.journals for each row execute function public.set_updated_at();
create trigger payouts_set_updated_at before update on public.payouts for each row execute function public.set_updated_at();
create trigger certificates_set_updated_at before update on public.certificates for each row execute function public.set_updated_at();
create trigger trading_goals_set_updated_at before update on public.trading_goals for each row execute function public.set_updated_at();
create trigger user_preferences_set_updated_at before update on public.user_preferences for each row execute function public.set_updated_at();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,display_name) values(new.id,coalesce(new.raw_user_meta_data->>'display_name',new.raw_user_meta_data->>'full_name'));
 insert into public.user_preferences(user_id) values(new.id);
 return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.trading_accounts enable row level security;
alter table public.prop_firm_accounts enable row level security;
alter table public.testing_workspaces enable row level security;
alter table public.trades enable row level security;
alter table public.journals enable row level security;
alter table public.trade_attachments enable row level security;
alter table public.financial_transactions enable row level security;
alter table public.payouts enable row level security;
alter table public.certificates enable row level security;
alter table public.trading_goals enable row level security;
alter table public.user_preferences enable row level security;

create policy profiles_select_own on public.profiles for select to authenticated using((select auth.uid())=id);
create policy profiles_insert_own on public.profiles for insert to authenticated with check((select auth.uid())=id);
create policy profiles_update_own on public.profiles for update to authenticated using((select auth.uid())=id) with check((select auth.uid())=id);
create policy user_preferences_manage_own on public.user_preferences for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy trading_accounts_manage_own on public.trading_accounts for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy prop_firm_accounts_manage_own on public.prop_firm_accounts for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy testing_workspaces_manage_own on public.testing_workspaces for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy trades_manage_own on public.trades for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy journals_manage_own on public.journals for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy trade_attachments_manage_own on public.trade_attachments for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy financial_transactions_manage_own on public.financial_transactions for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy payouts_manage_own on public.payouts for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy certificates_manage_own on public.certificates for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy trading_goals_manage_own on public.trading_goals for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
grant usage on schema public to authenticated;
grant select,insert,update,delete on all tables in schema public to authenticated;
