create index if not exists messages_image_path_idx on public.messages (image_path) where image_path is not null;

alter policy "members read their conversations' chat images" on storage.objects
  using (
    bucket_id = 'chat-images'
    and public.is_conversation_member(((storage.foldername(name))[1])::uuid, (select auth.uid()))
    and (
      owner_id = (select auth.uid())::text
      or exists (
        select 1 from public.messages m
        where m.image_path = objects.name
          and m.conversation_id = ((storage.foldername(objects.name))[1])::uuid
          and public.can_see_message(m.conversation_id, m.created_at)
      )
    )
  );
