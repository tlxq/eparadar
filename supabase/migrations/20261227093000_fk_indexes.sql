create index friendships_blocked_by_idx on public.friendships (blocked_by);
create index analytics_events_user_id_idx on public.analytics_events (user_id);
create index cars_owner_id_idx on public.cars (owner_id);
create index meetup_checkins_user_id_idx on public.meetup_checkins (user_id);
create index meetup_interests_user_id_idx on public.meetup_interests (user_id);
create index meetups_creator_id_idx on public.meetups (creator_id);
create index message_reactions_user_id_idx on public.message_reactions (user_id);
create index messages_sender_id_idx on public.messages (sender_id);
create index posts_author_id_idx on public.posts (author_id);
create index posts_car_id_idx on public.posts (car_id);
create index reports_reported_user_id_idx on public.reports (reported_user_id);
create index spot_photos_author_id_idx on public.spot_photos (author_id);

delete from public.messages m
where m.post_id is not null
  and not exists (select 1 from public.posts p where p.id = m.post_id)
  and btrim(m.body) = ''
  and m.image_path is null;

update public.messages m
set post_id = null
where m.post_id is not null
  and not exists (select 1 from public.posts p where p.id = m.post_id);

alter table public.messages
  add constraint messages_post_id_fkey
  foreign key (post_id) references public.posts (id) on delete cascade not valid;

alter table public.messages validate constraint messages_post_id_fkey;

create index messages_post_id_idx on public.messages (post_id);
