-- VarsityKe: Auto-expire & delete posts after 7 days

alter table public.posts
  add column if not exists expires_at timestamptz not null default (now() + interval '7 days');

-- Backfill existing posts to 7 days after their creation timestamp
update public.posts
  set expires_at = created_at + interval '7 days'
  where expires_at is distinct from created_at + interval '7 days';

create index if not exists idx_posts_expires_at
  on public.posts(expires_at);

-- Hide expired posts immediately via RLS even before scheduled cleanup runs
drop policy if exists "posts_select_authenticated" on public.posts;
create policy "posts_select_authenticated" on public.posts
  for select to authenticated
  using (expires_at > now());

-- Delete expired posts (cascades to post_likes, post_saves, comments, notifications)
create or replace function public.purge_expired_posts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted_count integer;
begin
  delete from public.posts where expires_at <= now();
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

-- Run hourly purge automatically when pg_cron is enabled on the Supabase project
create extension if not exists pg_cron;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'varsityke_purge_expired_posts') then
      perform cron.unschedule('varsityke_purge_expired_posts');
    end if;
    perform cron.schedule(
      'varsityke_purge_expired_posts',
      '0 * * * *',
      'select public.purge_expired_posts();'
    );
  end if;
exception
  when others then
    null;
end;
$$;

