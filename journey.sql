alter table public.radar_posts add column country text not null default 'CN' check (country in ('CN','JP'));
create table public.cctc_profiles(
 owner uuid primary key default auth.uid() references auth.users on delete cascade,
 display_name text not null check(length(trim(display_name)) between 1 and 48),
 photo text not null check(photo like 'data:image/jpeg;base64,%' and length(photo) between 100 and 90000),
 level text default '', subject text default '' check(length(subject)<=90), funding boolean default false,
 budget int check(budget between 0 and 10000000));
create table public.cctc_plan(
 id uuid primary key default gen_random_uuid(),owner uuid not null default auth.uid() references auth.users on delete cascade,
 country text not null check(country in ('CN','JP')), title text not null check(length(title) between 1 and 140),
 due timestamptz not null, done boolean default false, kind text not null);
create index plan_owner on public.cctc_plan(owner,due);
create table public.cctc_board(
 id uuid primary key default gen_random_uuid(),owner uuid not null default auth.uid() references auth.users on delete cascade,
 country text not null check(country in ('CN','JP')), parent uuid references public.cctc_board on delete cascade,
 message text not null check(length(trim(message)) between 4 and 900), state text not null default 'pending' check(state in ('pending','published','hidden')),
 created timestamptz not null default now());
create index board_owner on public.cctc_board(owner);
create index board_parent on public.cctc_board(parent);
create table public.cctc_audit(id bigint generated always as identity primary key, actor uuid, action text, target uuid, created timestamptz default now());
create table public.cctc_devices(
 endpoint text primary key check(length(endpoint)<1700),owner uuid not null default auth.uid() references auth.users on delete cascade,
 keys jsonb not null check(length(keys::text)<500), news boolean default true, tasks boolean default true,
 country text not null check(country in ('CN','JP')), since timestamptz not null default now());
create index devices_owner on public.cctc_devices(owner);
do $$
declare t text;
begin
foreach t in array array['cctc_profiles','cctc_plan','cctc_board','cctc_audit','cctc_devices'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 if t in ('cctc_profiles','cctc_plan','cctc_devices') then
 execute format('grant insert,update,delete on public.%I to authenticated',t);
 execute format('create policy own on public.%I for all to authenticated using(owner=(select auth.uid())) with check(owner=(select auth.uid()))',t);
 end if;
end loop; end $$;
grant select,update,delete on public.cctc_devices to service_role;
grant select on public.cctc_plan to service_role;
grant insert(message,country,parent),update(state) on public.cctc_board to authenticated;
create policy board_read on public.cctc_board for select to authenticated using(state='published' or owner=(select auth.uid()) or (select public.radar_editor()));
create policy board_submit on public.cctc_board for insert to authenticated with check(owner=(select auth.uid()) and state='pending');
create policy board_review on public.cctc_board for update to authenticated using((select public.radar_editor())) with check((select public.radar_editor()));
create policy audit_read on public.cctc_audit for select to authenticated using((select public.radar_editor()));
create function radar_private.record_review() returns trigger security definer language plpgsql set search_path='' as $$
begin
insert into public.cctc_audit(actor,action,target) values(auth.uid(),tg_table_name||' '||tg_op||' '||coalesce(to_jsonb(new)->>'state',to_jsonb(new)->>'published',''),new.id);
return new; end $$;
create trigger record_post after insert or update on public.radar_posts for each row execute function radar_private.record_review();
create trigger record_moderation after update on public.cctc_board for each row execute function radar_private.record_review();
