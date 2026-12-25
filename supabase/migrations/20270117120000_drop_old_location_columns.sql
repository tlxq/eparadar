drop trigger locations_fuzz_before_write on public.locations;
drop function public.fuzz_location_before_write();

create or replace function public.set_post_place_expiry() returns trigger
  language plpgsql
  set search_path = public
as $$
begin
  new.created_at := now();
  new.expires_at := fade_at(now());
  return new;
end;
$$;

create or replace function public.apply_hiding() returns trigger
  language plpgsql
  set search_path = public
as $$
begin
  if not new.sharing_enabled or new.hidden_until <= now() then
    new.hidden_until := null;
  end if;
  if new.hidden_until is not null then
    new.lat := null;
    new.lng := null;
    new.heading := null;
    new.moving := false;
  end if;
  return new;
end;
$$;

alter table public.locations
  drop column sharing_until,
  drop column approximate_enabled;
