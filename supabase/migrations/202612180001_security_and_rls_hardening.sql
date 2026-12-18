-- VarsityKe: Security & RLS Hardening
-- 1. Restrict SECURITY DEFINER trigger/maintenance functions from API roles (anon/authenticated)
-- 2. Restrict RLS helper functions from anon role
-- 3. Remove duplicate permissive SELECT policy on community_post_likes

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_post_likes_count() from public, anon, authenticated;
revoke execute on function public.sync_post_comments_count() from public, anon, authenticated;
revoke execute on function public.sync_comment_likes_count() from public, anon, authenticated;
revoke execute on function public.on_message_inserted() from public, anon, authenticated;
revoke execute on function public.sync_community_member_count() from public, anon, authenticated;
revoke execute on function public.sync_community_post_likes() from public, anon, authenticated;
revoke execute on function public.notify_on_post_like() from public, anon, authenticated;
revoke execute on function public.notify_on_comment() from public, anon, authenticated;
revoke execute on function public.notify_on_connection() from public, anon, authenticated;
revoke execute on function public.broadcast_dm_message() from public, anon, authenticated;
revoke execute on function public.broadcast_user_notification() from public, anon, authenticated;
revoke execute on function public.purge_expired_posts() from public, anon, authenticated;

revoke execute on function public.is_conversation_participant(uuid, uuid) from public, anon;
grant execute on function public.is_conversation_participant(uuid, uuid) to authenticated;

revoke execute on function public.is_community_member(uuid, uuid) from public, anon;
grant execute on function public.is_community_member(uuid, uuid) to authenticated;

revoke execute on function public.is_community_moderator(uuid, uuid) from public, anon;
grant execute on function public.is_community_moderator(uuid, uuid) to authenticated;

drop policy if exists "community_post_likes_manage_own" on public.community_post_likes;

drop policy if exists "community_post_likes_insert_own" on public.community_post_likes;
create policy "community_post_likes_insert_own" on public.community_post_likes
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "community_post_likes_delete_own" on public.community_post_likes;
create policy "community_post_likes_delete_own" on public.community_post_likes
  for delete to authenticated
  using (user_id = (select auth.uid()));

