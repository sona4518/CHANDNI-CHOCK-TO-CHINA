-- Deploy with briefing.ts as cctc-briefing after delivery.sql.
create table if not exists public.desk_preferences (
 owner uuid primary key default auth.uid() references auth.users on delete cascade,
 terms text[] not null check(cardinality(terms) between 1 and 25 and octet_length(terms::text)<5000),
 email boolean not null default false, push boolean not null default false,
 check(email or push)
);
create table if not exists public.desk_status (
 id integer primary key check(id=1), last_run timestamptz, email_ready boolean, push_ready boolean
);
create table if not exists public.desk_dispatch (
 owner uuid references auth.users on delete cascade, delivery_day date, channel text, primary key(owner,delivery_day,channel)
);
alter table public.desk_preferences enable row level security;
alter table public.desk_status enable row level security;
alter table public.desk_dispatch enable row level security;
revoke all on public.desk_preferences,public.desk_status,public.desk_dispatch from public,anon,authenticated;
grant select,insert,update,delete on public.desk_preferences to authenticated;
grant select on public.desk_status to authenticated;
grant select on public.desk_preferences to service_role;
grant select,insert,update,delete on public.desk_status,public.desk_dispatch to service_role;
drop policy if exists personal_desk on public.desk_preferences;
create policy personal_desk on public.desk_preferences for all to authenticated using(owner=(select auth.uid())) with check(owner=(select auth.uid()));
drop policy if exists read_status on public.desk_status;
create policy read_status on public.desk_status for select to authenticated using(true);
create or replace function radar_private.briefing() returns bigint language sql security invoker set search_path='' as $$
select net.http_post(url:='https://xwjtxcltbmdbciqdhdcv.supabase.co/functions/v1/cctc-briefing',
headers:=jsonb_build_object('x-pulse',token),body:='{}'::jsonb,timeout_milliseconds:=60000) from public.cctc_delivery where id=1;
$$;
revoke all on function radar_private.briefing() from public,anon,authenticated;
select cron.schedule('cctc-research-briefing','7,27,47 8-11 * * *','select radar_private.briefing()');

