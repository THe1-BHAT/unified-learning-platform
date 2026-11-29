create or replace function public.submit_quiz(p_quiz_id uuid, p_answers jsonb)
returns table (attempt_id uuid, score_percent smallint, passed boolean, coins_awarded integer, coin_balance bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_passing_percent smallint;
  v_total integer;
  v_answer_count integer;
  v_correct integer;
  v_score smallint;
  v_passed boolean;
  v_attempt_id uuid;
  v_coins_awarded integer := 0;
  v_balance bigint;
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'AUTH_REQUIRED';
  end if;
  if jsonb_typeof(p_answers) <> 'object' then
    raise exception using errcode = '22023', message = 'INVALID_ANSWERS';
  end if;

  select q.passing_percent into v_passing_percent
  from public.quizzes q join public.course_modules m on m.id = q.module_id
  where q.id = p_quiz_id and public.has_active_enrollment(m.course_id);
  if v_passing_percent is null then
    raise exception using errcode = '42501', message = 'QUIZ_UNAVAILABLE';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || p_quiz_id::text, 0));
  if (select count(*) from public.quiz_attempts qa
      where qa.user_id = v_user_id and qa.quiz_id = p_quiz_id
        and qa.submitted_at > now() - interval '1 hour') >= 30 then
    raise exception using errcode = 'P0001', message = 'QUIZ_ATTEMPT_LIMIT';
  end if;

  select count(*)::integer into v_total from public.quiz_questions qq where qq.quiz_id = p_quiz_id;
  select count(*)::integer into v_answer_count from jsonb_each(p_answers);
  if v_total = 0 or v_answer_count <> v_total
    or exists (
      select 1 from jsonb_each(p_answers) a
      where a.key !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        or jsonb_typeof(a.value) <> 'number'
        or a.value::text !~ '^(0|[1-9][0-9]*)$'
    )
    or exists (
      select 1 from jsonb_each(p_answers) a
      left join public.quiz_questions qq
        on qq.id = case
          when a.key ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then a.key::uuid
          else null
        end
       and qq.quiz_id = p_quiz_id
      where qq.id is null
    ) then
    raise exception using errcode = '22023', message = 'INVALID_ANSWERS';
  end if;

  select count(*) filter (where qq.correct_option = (p_answers ->> qq.id::text)::integer)::integer
  into v_correct from public.quiz_questions qq where qq.quiz_id = p_quiz_id;
  v_score := floor((100.0 * v_correct) / v_total)::smallint;
  v_passed := v_score >= v_passing_percent;

  insert into public.quiz_attempts(user_id, quiz_id, score_percent, passed, answers)
  values (v_user_id, p_quiz_id, v_score, v_passed, p_answers)
  returning id into v_attempt_id;

  if public.award_coin_reward(v_user_id, 'quiz_completion'::public.coin_reward_type,
      15, p_quiz_id, 'quiz:' || p_quiz_id::text) then
    v_coins_awarded := 15;
  end if;

  select w.balance into v_balance from public.coin_wallets w where w.user_id = v_user_id;
  return query select v_attempt_id, v_score, v_passed, v_coins_awarded, coalesce(v_balance, 0);
end;
$$;
revoke all on function public.submit_quiz(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz(uuid, jsonb) to authenticated;
