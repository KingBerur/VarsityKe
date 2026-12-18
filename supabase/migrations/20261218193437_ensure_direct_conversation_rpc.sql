create or replace function public.ensure_direct_conversation(p_peer_id uuid)
returns table (conversation_id uuid, topic text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_pair_key text;
  v_conversation_id uuid;
  v_topic text;
  v_is_request boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if p_peer_id is null or p_peer_id = v_user_id then
    raise exception 'A valid conversation participant is required'
      using errcode = '22023';
  end if;

  v_pair_key := least(v_user_id::text, p_peer_id::text)
    || '::'
    || greatest(v_user_id::text, p_peer_id::text);

  select c.id, c.topic
    into v_conversation_id, v_topic
    from public.conversations c
    where c.pair_key = v_pair_key
    for update;

  if not found then
    select exists (
      select 1
      from public.connections c
      where c.status = 'accepted'
        and (
          (c.requester_id = v_user_id and c.addressee_id = p_peer_id)
          or (c.requester_id = p_peer_id and c.addressee_id = v_user_id)
        )
    ) into v_is_request;
    v_is_request := not v_is_request;

    v_topic := 'dm:' || pg_catalog.gen_random_uuid()::text || ':messages';
    insert into public.conversations as inserted (
      pair_key,
      topic,
      created_by,
      is_request,
      request_status
    )
    values (
      v_pair_key,
      v_topic,
      v_user_id,
      v_is_request,
      case when v_is_request then 'pending' else 'accepted' end
    )
    on conflict (pair_key) do nothing
    returning inserted.id, inserted.topic
      into v_conversation_id, v_topic;

    if not found then
      select c.id, c.topic
        into v_conversation_id, v_topic
        from public.conversations c
        where c.pair_key = v_pair_key
        for update;
    end if;
  end if;

  if v_conversation_id is null or v_topic is null then
    raise exception 'Could not open this conversation.' using errcode = 'P0002';
  end if;

  insert into public.conversation_participants (conversation_id, user_id)
  values (v_conversation_id, v_user_id), (v_conversation_id, p_peer_id)
  on conflict (conversation_id, user_id) do nothing;

  return query select v_conversation_id, v_topic;
end;
$$;

revoke all on function public.ensure_direct_conversation(uuid) from public, anon;
grant execute on function public.ensure_direct_conversation(uuid) to authenticated;
