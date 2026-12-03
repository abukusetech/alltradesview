create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name'));
  insert into public.user_preferences (user_id) values (new.id);
  insert into public.trading_accounts (user_id, environment, name, currency, is_default)
  values (new.id, 'personal', 'Personal Account', 'USD', true);
  insert into public.subscriptions (user_id, plan_key, status)
  values (new.id, 'free', 'inactive');
  return new;
end;
$$;
