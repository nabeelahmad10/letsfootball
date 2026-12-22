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
  where f.key = (select d.key from public.feed d where d.next_at <= now() and (d.source = 'workday') = (kind = 'workday')
                 order by d.next_at limit 1 for update skip locked)
  returning f.* $$;

revoke all on function public.check_token(uuid), public.claim_feed(text) from public, anon, authenticated;
grant execute on function public.check_token(uuid), public.claim_feed(text) to service_role;
