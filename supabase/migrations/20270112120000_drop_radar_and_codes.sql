select cron.unschedule('purge-friend-code-attempts');

create or replace function public.purge_expired_map_data() returns void
  language plpgsql security definer
  set search_path to 'public'
as $$
begin
  update locations
  set hidden_until = null
  where hidden_until <= now();

  update locations
  set lat = null, lng = null, heading = null, moving = false
  where lat is not null
    and (updated_at < now() - interval '8 hours' or fade_at(updated_at) <= now());

  update locations
  set status_text = null
  where status_text is not null and status_expires_at < now();

  delete from heat_points
  where seen_at < now() - interval '12 hours' or fade_at(seen_at) <= now();
  delete from spot_photos where expires_at < now();
  delete from spots where expires_at < now();
  delete from meetup_checkins where checked_in_at < now() - interval '12 hours';
  delete from meetups where starts_at < now() - interval '1 day';
end;
$$;

drop function public.scan_nearby(double precision, double precision);
drop function public.leave_nearby();
drop function public.metres_between(double precision, double precision, double precision, double precision);
drop function public.redeem_friend_code(text);
drop function public.current_friend_code(boolean);
drop function public.generate_friend_code();
drop function public.purge_friend_code_attempts();

drop table public.nearby_presence;
drop table public.friend_codes;
drop table public.friend_code_attempts;
