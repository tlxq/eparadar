create function public.queue_orphan_storage_files()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  queued integer;
begin
  insert into public.storage_cleanup (bucket, path)
  select o.bucket_id, o.name
  from storage.objects o
  where o.created_at < now() - interval '24 hours'
    and (
      (o.bucket_id = 'avatars' and not exists (
        select 1 from public.profiles p where p.avatar_url = o.name))
      or (o.bucket_id = 'group-avatars' and not exists (
        select 1 from public.conversations c where c.avatar_path = o.name))
      or (o.bucket_id = 'car-photos' and not exists (
        select 1 from public.cars c
        where split_part(split_part(c.photo_url, '?', 1), '/object/public/car-photos/', 2) = o.name))
      or (o.bucket_id = 'spot-photos' and not exists (
        select 1 from public.spot_photos s where s.path = o.name))
      or (o.bucket_id = 'post-images' and not exists (
        select 1 from public.posts p where p.image_url = o.name))
      or (o.bucket_id = 'chat-images' and not exists (
        select 1 from public.messages m where m.image_path = o.name))
    )
  on conflict do nothing;

  get diagnostics queued = row_count;
  return queued;
end;
$$;

revoke execute on function public.queue_orphan_storage_files() from public, anon, authenticated;

select cron.schedule('queue-orphan-storage-files', '41 3 * * *', 'select public.queue_orphan_storage_files()');
