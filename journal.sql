create table public.radar_notes (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 title text not null check(length(trim(title)) between 1 and 120),
 body text not null check(length(body) between 1 and 12000),
 updated_at timestamptz not null default now()
);
create table public.radar_feedback (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 message text not null check(length(trim(message)) between 5 and 1500),
 resolved boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.radar_notes enable row level security;
alter table public.radar_feedback enable row level security;
revoke all on public.radar_notes,public.radar_feedback from public,anon,authenticated;
grant select,insert,update,delete on public.radar_notes to authenticated;
grant select,insert(message),update(resolved) on public.radar_feedback to authenticated;
create policy private_notes on public.radar_notes for all to authenticated using(owner=(select auth.uid())) with check(owner=(select auth.uid()));
create policy add_comment on public.radar_feedback for insert to authenticated with check(owner=(select auth.uid()) and resolved=false);
create policy see_comment on public.radar_feedback for select to authenticated using(owner=(select auth.uid()) or (select public.radar_editor()));
create policy resolve_comment on public.radar_feedback for update to authenticated using((select public.radar_editor())) with check((select public.radar_editor()));
create index radar_notes_owner on public.radar_notes(owner,updated_at desc);
create index radar_feedback_owner on public.radar_feedback(owner,created_at desc);