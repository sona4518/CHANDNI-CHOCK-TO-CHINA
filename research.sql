create extension if not exists pg_trgm with schema extensions;
create table public.rs_journals(id text primary key, metadata jsonb not null);
create table public.rs_categories(id integer primary key check(id between 0 and 17),label text not null);
create table public.rs_articles(id text primary key,journal text references public.rs_journals, published date not null, metadata jsonb not null,words text not null);
create index rs_order on public.rs_articles(published desc,id desc);
create index rs_search on public.rs_articles using gin(words extensions.gin_trgm_ops);
create index rs_terms on public.rs_articles using gin(to_tsvector('simple',words));
create table public.rs_article_categories(article text references public.rs_articles on delete cascade,category int references public.rs_categories,primary key(article,category));
create index rs_by_theme on public.rs_article_categories(category,article);
create table public.rs_sync_logs(time timestamptz primary key,metadata jsonb not null);
create table public.rs_bookmarks(owner uuid default auth.uid() references auth.users on delete cascade,article text not null,folder text not null,notes text,tags text,primary key(owner,article),check(length(notes)<=25000));
create table public.rs_alerts(owner uuid default auth.uid() references auth.users on delete cascade,name text not null,filters jsonb not null, primary key(owner,name),check(length(filters::text)<4000));
create table public.rs_queue(id bigint generated always as identity primary key,owner uuid not null default auth.uid() references auth.users on delete cascade, proposal text not null check(length(proposal) between 3 and 800), state text not null default 'Pending' check(state in ('Pending','Reviewed','Rejected')));
create table public.rs_overrides(article text primary key, tags int[] not null check(tags <@ array[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17]));
do $$ declare t text; begin
foreach t in array array['rs_articles','rs_categories','rs_journals','rs_article_categories','rs_sync_logs','rs_overrides','rs_bookmarks','rs_alerts','rs_queue'] loop
execute format('alter table public.%I enable row level security',t);
execute format('revoke all on public.%I from public,anon,authenticated',t);
if t in ('rs_alerts','rs_bookmarks') then
execute format('grant select,insert,update,delete on public.%I to authenticated',t);
execute format('create policy own on public.%I for all to authenticated using(owner=(select auth.uid())) with check(owner=(select auth.uid()))',t);
elsif t!='rs_queue' then
execute format('grant select on public.%I to anon,authenticated',t);
execute format('create policy browse on public.%I for select to anon,authenticated using(true)',t);
end if; end loop; end $$;
grant select,insert(proposal),update(state) on public.rs_queue to authenticated;
create policy propose on public.rs_queue for insert to authenticated with check(owner=auth.uid() and state='Pending');
create policy queue_read on public.rs_queue for select to authenticated using(owner=auth.uid() or public.radar_editor());
create policy review on public.rs_queue for update to authenticated using(public.radar_editor());
grant insert,update,delete on public.rs_overrides to authenticated;
create policy curate on public.rs_overrides for all to authenticated using(public.radar_editor()) with check(public.radar_editor());
create function public.rs_catalog(q text default '',before_date date default 'infinity',before_id text default '~',take int default 30) returns setof public.rs_articles language sql stable security invoker set search_path='' as $$
select * from public.rs_articles where (published,id)<(before_date,before_id) and (q='' or words ilike '%'||q||'%' or to_tsvector('simple',words) @@ plainto_tsquery('simple',q)) order by published desc,id desc limit least(100,greatest(1,take))
$$;
grant execute on function public.rs_catalog to anon,authenticated;
create function public.rs_import(secret text,payload jsonb) returns void language plpgsql security definer set search_path='' as $$
declare a jsonb;
begin
if encode(sha256(convert_to(secret,'UTF8')),'hex') is distinct from '355779abd79dd11efa425dc09f2071d547dcda2dc8a02f667de04abbf829f9b2' then raise exception 'Unauthorized'; end if;
insert into public.rs_categories select n-1,label from jsonb_array_elements_text(payload->'topics') with ordinality as t(label,n) on conflict(id) do update set label=excluded.label;
insert into public.rs_journals select x->>'id',x from jsonb_array_elements(payload->'journals') x on conflict(id) do update set metadata=excluded.metadata;
for a in select * from jsonb_array_elements(payload->'articles') loop
insert into public.rs_articles values(a->>'id',a->>'journal',(a->>'date')::date,a,concat_ws(' ',a->>'title',a->>'abstract',a->>'authors',a->>'doi',(select metadata->>'name' from public.rs_journals where id=a->>'journal'))) on conflict(id) do update set metadata=excluded.metadata,words=excluded.words,published=excluded.published,journal=excluded.journal;
delete from public.rs_article_categories where article=a->>'id';
insert into public.rs_article_categories select a->>'id',v::int from jsonb_array_elements_text(a->'tags') v;
end loop;
insert into public.rs_sync_logs select (x->>'time')::timestamptz,x from jsonb_array_elements(payload->'logs') x on conflict do nothing;
end $$;
revoke all on function public.rs_import from public,authenticated;
grant execute on function public.rs_import to anon;
