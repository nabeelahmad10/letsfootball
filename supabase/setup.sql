create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create schema if not exists private;

create table public.feed(
  key text primary key,
  source text not null,
  company jsonb not null,
  jobs jsonb not null default '{}',
  closed jsonb not null default '{}',
  skipped jsonb not null default '{}',
  health jsonb not null default '{}',
  cache text,
  next_at timestamptz not null default now()
);
create index feed_due on public.feed(next_at);
alter table public.feed enable row level security;
revoke all on public.feed from public, anon, authenticated;
grant select, insert, update, delete on public.feed to service_role;

create table private.token(t uuid primary key default gen_random_uuid());
insert into private.token default values;
revoke all on schema private from public, anon, authenticated;

create function public.check_token(t uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from private.token k where k.t = check_token.t) $$;

create function public.claim_feed(kind text) returns setof public.feed language sql security invoker set search_path = '' as $$
  update public.feed f set next_at = now() + interval '10 minutes'
  where f.key = (select d.key from public.feed d where d.next_at <= now() and (d.source in ('workday','eightfold')) = (kind = 'workday')
                 order by d.next_at, d.health->>'lastTry' nulls first limit 1 for update skip locked)
  returning f.* $$;

revoke all on function public.check_token(uuid), public.claim_feed(text) from public, anon, authenticated;
grant execute on function public.check_token(uuid), public.claim_feed(text) to service_role;

-- Timer. Replace the address if the project changes.
create function private.ping(body jsonb) returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(url := 'https://yyzyfivnjqaqyjhkgljh.supabase.co/functions/v1/check', body := body,
    headers := jsonb_build_object('content-type','application/json','x-check-token',(select t::text from private.token limit 1)), timeout_milliseconds := 20000) $$;
revoke all on function private.ping(jsonb) from public, anon, authenticated;
select private.ping('{"sync":true}');
-- Four companies a minute covers every ordinary company in under 30 minutes. Workday and Eightfold sites limit visitors, so they go one at a time.
select cron.schedule('check-fast','* * * * *',$$select private.ping('{"kind":"fast"}') from generate_series(1,4)$$);
select cron.schedule('check-workday','*/4 * * * *',$$select private.ping('{"kind":"workday"}')$$);
select cron.schedule('sync-companies','23 21 * * *',$$select private.ping('{"sync":true}')$$);
select cron.schedule('clean-logs','41 21 * * *',$$delete from cron.job_run_details where end_time < now() - interval '2 days'$$);

-- Phone alerts. Only the push address a browser gives is stored.
create table public.push(endpoint text primary key check (length(endpoint) < 1000), fails int not null default 0, created_at timestamptz not null default now());
create table public.push_state(id boolean primary key default true check (id), jwk jsonb, pub text, pending boolean not null default false, sent_at timestamptz);
alter table public.push enable row level security;
alter table public.push_state enable row level security;
revoke all on public.push, public.push_state from public, anon, authenticated;
grant select, insert, update, delete on public.push, public.push_state to service_role;
select cron.schedule('send-alerts','*/5 * * * *',$$select private.ping('{"notify":true}') where exists(select 1 from public.push_state where pending)$$);

-- Refresh from the app. Takes up to 12 companies, longest unchecked first, at most once a minute for everyone together.
-- A company is due only after its own gap: 10 minutes, or a third of its normal gap. Workday and Eightfold sites limit visitors,
-- so at most one of them is added, only after an hour, and never while it has asked us to slow down.
create table public.refresh_state(id boolean primary key default true check (id), at timestamptz not null default '2000-01-01');
insert into public.refresh_state default values;
alter table public.refresh_state enable row level security;
revoke all on public.refresh_state from public, anon, authenticated;
create function public.refresh_due() returns int language plpgsql security definer set search_path = '' as $$
declare fast int; slow int;
begin
  update public.refresh_state set at = now() where at < now() - interval '1 minute';
  if not found then return 0; end if;
  with due as (select f.key from public.feed f where f.source not in ('workday','eightfold')
      and coalesce((f.health->>'lastTry')::timestamptz, '2000-01-01') < now() - make_interval(mins => greatest(10, coalesce((f.company->>'every')::int, 30) / 3))
      and (f.health->>'limitedAt' is null or (f.health->>'limitedAt')::timestamptz < now() - interval '2 hours')
      and (f.next_at <= now() or f.next_at > now() + interval '10 minutes')
    order by f.health->>'lastTry' nulls first limit 12)
  update public.feed f set next_at = now() - interval '1 day' from due where f.key = due.key;
  get diagnostics fast = row_count;
  with due as (select f.key from public.feed f where f.source in ('workday','eightfold')
      and coalesce((f.health->>'lastTry')::timestamptz, '2000-01-01') < now() - interval '1 hour'
      and not exists (select 1 from public.feed g where g.source = f.source and g.company->>'host' = f.company->>'host' and (g.health->>'limitedAt')::timestamptz > now() - interval '2 hours')
      and (f.next_at <= now() or f.next_at > now() + interval '10 minutes')
    order by f.health->>'lastTry' nulls first limit 1)
  update public.feed f set next_at = now() - interval '1 day' from due where f.key = due.key;
  get diagnostics slow = row_count;
  perform private.ping('{"kind":"fast"}') from generate_series(1, fast);
  perform private.ping('{"kind":"workday"}') from generate_series(1, slow);
  return fast + slow;
end $$;
revoke all on function public.refresh_due() from public, anon, authenticated;
grant execute on function public.refresh_due() to service_role;

-- Phone agent. The phone number and Twilio keys are function secrets (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM, MY_PHONE), never stored here.
create table public.called(job_id text primary key, at timestamptz not null default now());
create table public.calls(id uuid primary key default gen_random_uuid(), kind text not null, jobs jsonb not null, status text not null, created_at timestamptz not null default now());
alter table public.called enable row level security;
alter table public.calls enable row level security;
revoke all on public.called, public.calls from public, anon, authenticated;
grant select, insert, update, delete on public.called, public.calls to service_role;
create function private.ping_call(body jsonb) returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(url := 'https://yyzyfivnjqaqyjhkgljh.supabase.co/functions/v1/call', body := body,
    headers := jsonb_build_object('content-type','application/json','x-check-token',(select t::text from private.token limit 1)), timeout_milliseconds := 30000) $$;
revoke all on function private.ping_call(jsonb) from public, anon, authenticated;
select cron.schedule('call-new-jobs','*/5 * * * *',$$select private.ping_call('{}')$$);
