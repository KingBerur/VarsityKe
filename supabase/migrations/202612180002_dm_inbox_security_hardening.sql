-- Restrict DM inbox realtime trigger functions from API roles (anon/authenticated)
revoke execute on function public.broadcast_dm_inbox_updated() from public, anon, authenticated;
revoke execute on function public.broadcast_request_status_updated() from public, anon, authenticated;

