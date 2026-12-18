-- Notify each account's inbox when a new DM or message request is created.
-- This also lets recipients discover a new conversation before they know its
-- private per-conversation Realtime topic.

drop policy if exists "realtime_inbox_read_own" on realtime.messages;
create policy "realtime_inbox_read_own" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and (select realtime.topic()) = ('user:' || (select auth.uid())::text || ':inbox')
  );

create or replace function public.broadcast_dm_inbox_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  participant_id uuid;
begin
  for participant_id in
    select cp.user_id
    from public.conversation_participants cp
    where cp.conversation_id = new.conversation_id
  loop
    perform realtime.send(
      jsonb_build_object('conversation_id', new.conversation_id),
      'inbox_updated',
      'user:' || participant_id::text || ':inbox',
      true
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_broadcast_dm_inbox_updated on public.messages;
create trigger trg_broadcast_dm_inbox_updated
  after insert on public.messages
  for each row execute function public.broadcast_dm_inbox_updated();

create or replace function public.broadcast_request_status_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  participant_id uuid;
begin
  if new.request_status is distinct from old.request_status then
    for participant_id in
      select cp.user_id
      from public.conversation_participants cp
      where cp.conversation_id = new.id
    loop
      perform realtime.send(
        jsonb_build_object('conversation_id', new.id),
        'inbox_updated',
        'user:' || participant_id::text || ':inbox',
        true
      );
    end loop;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_broadcast_request_status_updated on public.conversations;
create trigger trg_broadcast_request_status_updated
  after update of request_status on public.conversations
  for each row execute function public.broadcast_request_status_updated();
