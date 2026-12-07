insert into public.profile_bios (user_id, bio, updated_at)
select id, left(btrim(bio), 160), now() from public.profiles where btrim(coalesce(bio, '')) <> ''
on conflict (user_id) do nothing;

drop trigger move_profile_bio on public.profiles;

drop function public.move_profile_bio();

alter table public.profiles drop column bio;
