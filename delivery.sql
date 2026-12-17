create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create table public.cctc_delivery (id int primary key check(id=1), token text not null default gen_random_uuid()::text, vapid jsonb, heartbeat timestamptz);
alter table public.cctc_delivery enable row level security;
revoke all on public.cctc_delivery from public,anon,authenticated;
grant select,update on public.cctc_delivery to service_role;
insert into public.cctc_delivery(id) values(1);
create function radar_private.pulse() returns bigint language sql security invoker set search_path='' as $$
select net.http_post(url:='https://xwjtxcltbmdbciqdhdcv.supabase.co/functions/v1/cctc-delivery',
headers:=jsonb_build_object('x-pulse',token),body:='{}'::jsonb,timeout_milliseconds:=45000) from public.cctc_delivery where id=1;
$$;
revoke all on function radar_private.pulse() from public,anon,authenticated;
select cron.schedule('cctc-reminders','*/5 * * * *','select radar_private.pulse()');
