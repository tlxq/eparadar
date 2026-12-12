alter table public.profiles
  add constraint profiles_username_chars
    check (username ~ '^[a-z0-9._]+$');
