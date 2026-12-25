begin;
create schema if not exists cctc_voice;
revoke all on schema cctc_voice from public,anon,authenticated;
create table if not exists cctc_voice.tickets (
  ticket uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  issued timestamptz not null default clock_timestamp(),
  used boolean not null default false
);
create index if not exists voice_by_owner on cctc_voice.tickets(owner_id,issued);
create index if not exists voice_expiry on cctc_voice.tickets(issued);
alter table cctc_voice.tickets enable row level security;
revoke all on cctc_voice.tickets from public,anon,authenticated;
create or replace function public.cctc_voice_issue() returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid(); t uuid;
begin
  if u is null or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text,3126));
  delete from cctc_voice.tickets where issued < clock_timestamp()-interval '1 minute';
  if (select count(*) from cctc_voice.tickets where owner_id=u)>=6 then return null; end if;
  insert into cctc_voice.tickets(owner_id) values(u) returning ticket into t;
  return t;
end;
$$;
create or replace function public.cctc_voice_use(p_ticket uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  update cctc_voice.tickets set used=true where ticket=p_ticket and not used
    and issued>=clock_timestamp()-interval '25 seconds';
  return found;
end;
$$;
revoke all on function public.cctc_voice_issue() from public,anon,authenticated;
revoke all on function public.cctc_voice_use(uuid) from public,anon,authenticated;
grant execute on function public.cctc_voice_issue() to authenticated;
grant execute on function public.cctc_voice_use(uuid) to anon;
notify pgrst,'reload schema';
commit;