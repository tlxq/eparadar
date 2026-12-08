alter table public.profiles
  add constraint profiles_display_name_length
    check (char_length(btrim(display_name)) between 1 and 40),
  add constraint profiles_username_length
    check (char_length(username) between 3 and 20);

alter table public.posts
  add constraint posts_body_length
    check (body is null or (char_length(btrim(body)) >= 1 and char_length(body) <= 500));

alter table public.messages
  add constraint messages_body_length check (char_length(body) <= 2000);

alter table public.cars
  add constraint cars_make_length check (char_length(btrim(make)) between 1 and 40),
  add constraint cars_model_length check (char_length(btrim(model)) between 1 and 40),
  add constraint cars_nickname_length
    check (nickname is null or char_length(btrim(nickname)) between 1 and 40);

alter table public.conversations
  add constraint conversations_name_length
    check (name is null or char_length(btrim(name)) between 1 and 40);

alter table public.analytics_events
  add constraint analytics_events_event_name_length
    check (char_length(event_name) between 1 and 64);
