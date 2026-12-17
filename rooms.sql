alter table public.cctc_board
 add column topic varchar(40) not null default 'Questions',
 add column campus varchar(65) not null default '',
 add column event_day date,
 add column alias varchar(28) not null default '',
 add column alumni_verified boolean not null default false;
grant insert(topic,campus,event_day,alias),update(alumni_verified) on public.cctc_board to authenticated;
-- Authenticated updates still require the existing editor-only board_review policy.
create index cctc_rooms_latest on public.cctc_board(country, created desc);
