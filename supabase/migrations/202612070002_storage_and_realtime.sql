-- VarsityKe Milestone 4: Storage Buckets & Private Realtime Authorization
-- Covers: Images/Media Storage (avatars, covers, post-media, chat-attachments)
-- and Realtime Private Channel Authorization for Broadcast & Presence.

-- ---------------------------------------------------------------------------
-- 1. Storage Buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('covers', 'covers', true),
  ('post-media', 'post-media', true),
  ('chat-attachments', 'chat-attachments', true)
on conflict (id) do nothing;

-- Public reads for media assets, scoped owner writes by first path segment (<uid>/...)
drop policy if exists "public_media_read" on storage.objects;
create policy "public_media_read" on storage.objects
  for select
  using (bucket_id in ('avatars', 'covers', 'post-media', 'chat-attachments'));

drop policy if exists "authenticated_media_insert" on storage.objects;
create policy "authenticated_media_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars', 'covers', 'post-media', 'chat-attachments')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "authenticated_media_update" on storage.objects;
create policy "authenticated_media_update" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars', 'covers', 'post-media', 'chat-attachments')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "authenticated_media_delete" on storage.objects;
create policy "authenticated_media_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars', 'covers', 'post-media', 'chat-attachments')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ---------------------------------------------------------------------------
-- 2. Realtime Private Channel Authorization (Broadcast + Presence)
-- Topics:
--   - dm:<conversation_id>:messages  (restricted to conversation participants)
--   - user:<profile_id>:notifications (restricted to recipient)
--   - presence:campus:online         (authenticated VarsityKe presence room)
-- ---------------------------------------------------------------------------
drop policy if exists "realtime_dm_read_broadcast_presence" on realtime.messages;
create policy "realtime_dm_read_broadcast_presence" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and (
      exists (
        select 1
        from public.conversations c
        join public.conversation_participants cp on cp.conversation_id = c.id
        where c.topic = (select realtime.topic())
          and cp.user_id = (select auth.uid())
      )
      or (select realtime.topic()) = ('user:' || (select auth.uid())::text || ':notifications')
      or (select realtime.topic()) = 'presence:campus:online'
    )
  );

drop policy if exists "realtime_dm_write_broadcast_presence" on realtime.messages;
create policy "realtime_dm_write_broadcast_presence" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and (
      exists (
        select 1
        from public.conversations c
        join public.conversation_participants cp on cp.conversation_id = c.id
        where c.topic = (select realtime.topic())
          and cp.user_id = (select auth.uid())
      )
      or (select realtime.topic()) = 'presence:campus:online'
    )
  );

-- ---------------------------------------------------------------------------
-- 3. Database Trigger -> Private Realtime Broadcast for DM & Notifications
-- ---------------------------------------------------------------------------
create or replace function public.broadcast_dm_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  conv_topic text;
begin
  select topic into conv_topic
  from public.conversations
  where id = coalesce(new.conversation_id, old.conversation_id);

  if conv_topic is not null then
    perform realtime.send(
      jsonb_build_object(
        'op', tg_op,
        'id', new.id,
        'conversation_id', new.conversation_id,
        'sender_id', new.sender_id,
        'body', new.body,
        'reply_to_id', new.reply_to_id,
        'attachment_url', new.attachment_url,
        'attachment_kind', new.attachment_kind,
        'attachment_name', new.attachment_name,
        'attachment_size_label', new.attachment_size_label,
        'deleted', new.deleted,
        'read_at', new.read_at,
        'created_at', new.created_at
      ),
      case when tg_op = 'INSERT' then 'message_created' else 'message_updated' end,
      conv_topic,
      true
    );
  end if;

  return null;
end;
$$;

drop trigger if exists trg_broadcast_dm_message on public.messages;
create trigger trg_broadcast_dm_message
  after insert or update on public.messages
  for each row execute function public.broadcast_dm_message();

create or replace function public.broadcast_user_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object(
      'id', new.id,
      'recipient_id', new.recipient_id,
      'actor_id', new.actor_id,
      'category', new.category,
      'text', new.text,
      'post_id', new.post_id,
      'community_id', new.community_id,
      'conversation_id', new.conversation_id,
      'read', new.read,
      'created_at', new.created_at
    ),
    'notification_created',
    'user:' || new.recipient_id::text || ':notifications',
    true
  );
  return null;
end;
$$;

drop trigger if exists trg_broadcast_user_notification on public.notifications;
create trigger trg_broadcast_user_notification
  after insert on public.notifications
  for each row execute function public.broadcast_user_notification();

