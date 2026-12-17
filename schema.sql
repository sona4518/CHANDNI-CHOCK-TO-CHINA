create table if not exists public.applications (
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 opportunity text not null check(length(opportunity) between 1 and 80),
 stage text not null check(stage in ('Shortlisted','Applying','Submitted','Accepted','Rejected','Closed')),
 primary key(user_id,opportunity)
);
alter table public.applications enable row level security;
revoke all on public.applications from public,anon,authenticated;
grant select,insert,update,delete on public.applications to authenticated;
drop policy if exists own_records on public.applications;
create policy own_records on public.applications for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);