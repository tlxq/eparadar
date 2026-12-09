CREATE OR REPLACE FUNCTION public.report_content(p_target_type text, p_target_id uuid, p_reason text, p_details text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
declare
  caller uuid := auth.uid();
  target_user uuid;
  target_text text;
  target_found boolean := false;
  clean_details text := nullif(btrim(p_details), '');
begin
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  if p_reason = 'annat' and clean_details is null then
    raise exception 'Skriv kort vad det gäller.';
  end if;

  if p_target_type = 'post' then
    select author_id, coalesce(body, '') || coalesce(' [bild: ' || image_url || ']', '')
      into target_user, target_text from posts where id = p_target_id;
  elsif p_target_type = 'message' then
    select sender_id, btrim(body || coalesce(' [bild: ' || image_path || ']', ''))
      into target_user, target_text from messages where id = p_target_id;
  elsif p_target_type = 'profile' then
    select p.id, p.display_name || ' (@' || p.username || ')' || coalesce(' ' || b.bio, '')
      into target_user, target_text
      from profiles p left join profile_bios b on b.user_id = p.id
      where p.id = p_target_id;
  elsif p_target_type = 'spot' then
    select creator_id, coalesce(name, warning_type) into target_user, target_text
      from spots where id = p_target_id;
  elsif p_target_type = 'spot_photo' then
    select author_id, '[bild: ' || path || ']' into target_user, target_text
      from spot_photos where id = p_target_id;
  elsif p_target_type = 'meetup' then
    select creator_id, title into target_user, target_text from meetups where id = p_target_id;
  elsif p_target_type = 'status' then
    select user_id, 'Status: ' || status_text into target_user, target_text
      from locations
      where user_id = p_target_id and status_text is not null and status_expires_at > now();
  elsif p_target_type = 'conversation' then
    select true, 'Grupp: ' || coalesce(name, '(inget namn)') || coalesce(' [bild: ' || avatar_path || ']', '')
      into target_found, target_text
      from conversations where id = p_target_id and is_group;
  else
    raise exception 'Okänd typ.';
  end if;

  if target_user is null and not coalesce(target_found, false) then
    raise exception 'Hittade inte det du vill rapportera.';
  end if;

  if target_user = caller then
    raise exception 'Du kan inte rapportera dig själv.';
  end if;

  if (
    select count(*) from reports
    where reporter_id = caller and created_at > now() - interval '1 hour'
  ) >= 20 then
    raise exception 'Du har rapporterat mycket på kort tid. Försök igen senare.';
  end if;

  target_text := left(target_text, 1000);

  insert into reports (reporter_id, reported_user_id, target_type, target_id, reason, details, snapshot)
  values (caller, target_user, p_target_type, p_target_id, p_reason, clean_details, target_text)
  on conflict (reporter_id, target_type, target_id, md5(coalesce(snapshot, ''))) do nothing;
end;
$$;

drop function public.attach_profile_bio_to_report(uuid);
