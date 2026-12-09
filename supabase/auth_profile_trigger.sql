-- Run once in Supabase Dashboard > SQL Editor after creating the project schema
-- with `npx prisma db push`.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Reattach a legacy profile with the same email only after ownership is verified.
  if exists (
    select 1 from public.profiles where email = new.email and id <> new.id
  ) then
    if new.email_confirmed_at is null then
      return new;
    end if;

    update public.profiles
    set id = new.id,
        full_name = coalesce(new.raw_user_meta_data ->> 'full_name', full_name),
        email_verified_at = new.email_confirmed_at,
        password_hash = null,
        updated_at = now()
    where email = new.email and id <> new.id;
  else
    insert into public.profiles (id, email, full_name, email_verified_at, updated_at)
    values (new.id, new.email, new.raw_user_meta_data ->> 'full_name', new.email_confirmed_at, now())
    on conflict (id) do update set
      email = excluded.email,
      full_name = coalesce(excluded.full_name, public.profiles.full_name),
      email_verified_at = excluded.email_verified_at,
      password_hash = null,
      updated_at = now();
  end if;

  insert into public.coin_wallets (user_id, balance, updated_at)
  values (new.id, 50, now())
  on conflict (user_id) do nothing;

  insert into public.coin_transactions
    (user_id, reward_type, amount, reference_id, idempotency_key, balance_after)
  values (new.id, 'signup', 50, new.id, 'signup', 50)
  on conflict (user_id, idempotency_key) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of email, raw_user_meta_data, email_confirmed_at on auth.users
  for each row execute function public.handle_new_auth_user();
