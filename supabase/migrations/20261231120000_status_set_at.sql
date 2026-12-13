alter table public.locations add column status_set_at timestamptz;

update public.locations
set status_set_at = status_expires_at - interval '1 hour'
where status_text is not null and status_expires_at is not null;

create or replace function public.set_status_expiry() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status_text is null then
    new.status_expires_at := null;
    new.status_set_at := null;
  elsif tg_op = 'INSERT'
    or new.status_text is distinct from old.status_text
    or new.status_expires_at is distinct from old.status_expires_at then
    new.status_text := btrim(new.status_text);
    new.status_set_at := now();
    new.status_expires_at := now() + interval '1 hour';
  else
    new.status_set_at := old.status_set_at;
  end if;
  return new;
end;
$$;
