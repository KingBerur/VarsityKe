create or replace function public.accept_dm_request_on_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations
    set is_request = false,
        request_status = 'accepted'
    where id = new.conversation_id
      and created_by <> new.sender_id
      and is_request
      and request_status = 'pending';

  return new;
end;
$$;

revoke all on function public.accept_dm_request_on_reply() from public, anon, authenticated;

drop trigger if exists trg_accept_dm_request_on_reply on public.messages;
create trigger trg_accept_dm_request_on_reply
  after insert on public.messages
  for each row execute function public.accept_dm_request_on_reply();
