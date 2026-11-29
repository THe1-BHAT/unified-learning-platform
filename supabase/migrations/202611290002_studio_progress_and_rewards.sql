create table public.learner_studio_progress (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  progress jsonb not null default '{}'::jsonb check (jsonb_typeof(progress) = 'object'),
  updated_at timestamptz not null default now()
);

create table public.learner_studio_completions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null check (activity_type in ('video', 'quiz')),
  activity_key text not null check (activity_key ~ '^[a-zA-Z0-9:_-]{1,120}$'),
  completed_at timestamptz not null default now(),
  primary key (user_id, activity_type, activity_key)
);

alter table public.learner_studio_progress enable row level security;
alter table public.learner_studio_completions enable row level security;

create policy "learners read own studio progress" on public.learner_studio_progress
  for select to authenticated using (user_id = (select auth.uid()));
create policy "learners read own studio completions" on public.learner_studio_completions
  for select to authenticated using (user_id = (select auth.uid()));

grant select on public.learner_studio_progress, public.learner_studio_completions to authenticated;
revoke insert, update, delete on public.learner_studio_progress, public.learner_studio_completions from anon, authenticated;

create or replace function public.save_learner_studio_progress(p_progress jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'AUTH_REQUIRED';
  end if;
  if p_progress is null or jsonb_typeof(p_progress) <> 'object'
    or octet_length(p_progress::text) > 262144 then
    raise exception using errcode = '22023', message = 'INVALID_STUDIO_PROGRESS';
  end if;

  insert into public.learner_studio_progress(user_id, progress, updated_at)
  values (v_user_id, p_progress, now())
  on conflict (user_id) do update
    set progress = excluded.progress, updated_at = excluded.updated_at;
end;
$$;
revoke all on function public.save_learner_studio_progress(jsonb) from public, anon;
grant execute on function public.save_learner_studio_progress(jsonb) to authenticated;

create or replace function public.record_studio_completion(p_activity_type text, p_activity_key text)
returns table (completed boolean, coins_awarded integer, coin_balance bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_inserted integer := 0;
  v_amount integer;
  v_reward_type public.coin_reward_type;
  v_balance bigint;
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'AUTH_REQUIRED';
  end if;
  if p_activity_type is null or p_activity_type not in ('video', 'quiz')
    or p_activity_key is null
    or p_activity_key !~ '^[a-zA-Z0-9:_-]{1,120}$' then
    raise exception using errcode = '22023', message = 'INVALID_STUDIO_COMPLETION';
  end if;

  v_amount := case when p_activity_type = 'video' then 10 else 15 end;
  v_reward_type := case when p_activity_type = 'video'
    then 'video_completion'::public.coin_reward_type
    else 'quiz_completion'::public.coin_reward_type end;

  insert into public.learner_studio_completions(user_id, activity_type, activity_key)
  values (v_user_id, p_activity_type, p_activity_key)
  on conflict (user_id, activity_type, activity_key) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 1 then
    perform public.award_coin_reward(
      v_user_id,
      v_reward_type,
      v_amount,
      gen_random_uuid(),
      'studio:' || p_activity_type || ':' || p_activity_key
    );
  else
    v_amount := 0;
  end if;

  select w.balance into v_balance from public.coin_wallets w where w.user_id = v_user_id;
  return query select true, v_amount, coalesce(v_balance, 0);
end;
$$;
revoke all on function public.record_studio_completion(text, text) from public, anon;
grant execute on function public.record_studio_completion(text, text) to authenticated;
