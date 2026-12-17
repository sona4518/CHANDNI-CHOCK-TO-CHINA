create schema if not exists radar_private;
revoke all on schema radar_private from public,anon,authenticated;
create table radar_private.editors(email text primary key);
create function public.radar_editor() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from radar_private.editors e join auth.users u on lower(u.email)=e.email where u.id=auth.uid() and u.email_confirmed_at is not null)
$$;
revoke all on function public.radar_editor() from public,anon;
grant execute on function public.radar_editor() to authenticated;
create table public.radar_posts(
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(trim(title)) between 3 and 160),
 org text not null check(length(trim(org)) between 2 and 120),
 cat text not null check(length(cat) between 2 and 64),
 description text not null check(length(trim(description)) between 10 and 1000),
 url text not null check(url ~ '^https://[a-zA-Z0-9.-]+/'),
 deadline date,
 published boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.radar_posts enable row level security;
revoke all on public.radar_posts from public,anon,authenticated;
grant select on public.radar_posts to anon,authenticated;
grant insert,update on public.radar_posts to authenticated;
create policy visible on public.radar_posts for select using(published);
create policy editor on public.radar_posts for all to authenticated using ((select public.radar_editor())) with check ((select public.radar_editor()));
create table public.radar_reads(
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 seen text[] not null default '{}'
);
alter table public.radar_reads enable row level security;
revoke all on public.radar_reads from public,anon,authenticated;
grant select,insert,update on public.radar_reads to authenticated;
create policy personal on public.radar_reads for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));