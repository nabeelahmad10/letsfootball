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
                 order by d.next_at limit 1 for update skip locked)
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
