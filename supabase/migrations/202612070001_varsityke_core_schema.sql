-- VarsityKe Milestone 4: Core PostgreSQL Schema & Row Level Security
-- Covers: Auth/Student Accounts, Academic Profiles, Posts, Comments,
-- Connections, Messaging, Communities, Notifications, Safety/Blocks.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Student accounts & academic profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  name text not null default '',
  age integer check (age is null or (age >= 16 and age <= 80)),
  email text not null,
  bio text not null default '',
  avatar_url text,
  cover_url text,
  avatar_variant text not null default 'gradient' check (avatar_variant in ('gradient', 'elevated')),
  online boolean not null default false,
  last_seen_at timestamptz not null default now(),
  onboarded boolean not null default false,
  show_active_status boolean not null default true,
  read_receipts boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.academic_profiles (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  institution text not null default '',
  course text not null default '',
  study_year text not null default 'Year 1' check (
    study_year in ('Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Postgrad')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_academic_profiles_institution
  on public.academic_profiles(institution);
create index if not exists idx_academic_profiles_course
  on public.academic_profiles(course);

-- Automatically provision profile + academic_profile rows on Supabase Auth sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_handle text;
  final_handle text;
begin
  base_handle := regexp_replace(lower(split_part(coalesce(new.email, 'student'), '@', 1)), '[^a-z0-9._-]', '', 'g');
  if base_handle = '' then
    base_handle := 'student';
  end if;
  final_handle := base_handle || '-' || substr(replace(new.id::text, '-', ''), 1, 6);

  insert into public.profiles (id, username, email, name, onboarded, online)
  values (
    new.id,
    final_handle,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    false,
    true
  )
  on conflict (id) do nothing;

  insert into public.academic_profiles (profile_id)
  values (new.id)
  on conflict (profile_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. Posts, likes, saves & comments
-- ---------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 280),
  tone text not null default 'aurora' check (tone in ('aurora', 'slate', 'contrast')),
  media_url text,
  media_type text check (media_type is null or media_type in ('image', 'video')),
  media_alt text,
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_author_created
  on public.posts(author_id, created_at desc);
create index if not exists idx_posts_created
  on public.posts(created_at desc);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_saves (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  likes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_post_created
  on public.comments(post_id, created_at asc);

create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

-- Keep post like/comment counters consistent automatically
create or replace function public.sync_post_likes_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set likes_count = likes_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set likes_count = greatest(0, likes_count - 1) where id = old.post_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_post_likes_count on public.post_likes;
create trigger trg_post_likes_count
  after insert or delete on public.post_likes
  for each row execute function public.sync_post_likes_count();

create or replace function public.sync_post_comments_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set comments_count = comments_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set comments_count = greatest(0, comments_count - 1) where id = old.post_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_post_comments_count on public.comments;
create trigger trg_post_comments_count
  after insert or delete on public.comments
  for each row execute function public.sync_post_comments_count();

create or replace function public.sync_comment_likes_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.comments set likes_count = likes_count + 1 where id = new.comment_id;
  elsif tg_op = 'DELETE' then
    update public.comments set likes_count = greatest(0, likes_count - 1) where id = old.comment_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_comment_likes_count on public.comment_likes;
create trigger trg_comment_likes_count
  after insert or delete on public.comment_likes
  for each row execute function public.sync_comment_likes_count();

-- ---------------------------------------------------------------------------
-- 3. Connections & blocks
-- ---------------------------------------------------------------------------
create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint connections_distinct_users check (requester_id <> addressee_id),
  constraint connections_unique_pair unique (requester_id, addressee_id)
);

create index if not exists idx_connections_users
  on public.connections(requester_id, addressee_id);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_distinct check (blocker_id <> blocked_id)
);

-- ---------------------------------------------------------------------------
-- 4. Messaging (Conversations, Participants, Messages, Reactions)
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  pair_key text not null unique,
  topic text not null unique,
  created_by uuid not null references public.profiles(id) on delete cascade,
  is_request boolean not null default false,
  request_status text not null default 'accepted' check (request_status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  pinned boolean not null default false,
  muted boolean not null default false,
  unread_count integer not null default 0,
  last_read_at timestamptz,
  draft text not null default '',
  cleared_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index if not exists idx_conv_participants_user
  on public.conversation_participants(user_id, conversation_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '',
  reply_to_id uuid references public.messages(id) on delete set null,
  attachment_url text,
  attachment_kind text check (attachment_kind is null or attachment_kind in ('image', 'file')),
  attachment_name text,
  attachment_size_label text,
  deleted boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages(conversation_id, created_at asc);

create table if not exists public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

-- Security-definer membership helper to avoid RLS recursion
create or replace function public.is_conversation_participant(conv_id uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_participants cp
    where cp.conversation_id = conv_id
      and cp.user_id = uid
  );
$$;

-- Bump conversation timestamp & recipient unread_count when a message is inserted
create or replace function public.on_message_inserted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations
    set updated_at = new.created_at
    where id = new.conversation_id;

  update public.conversation_participants
    set unread_count = unread_count + 1
    where conversation_id = new.conversation_id
      and user_id <> new.sender_id;

  return new;
end;
$$;

drop trigger if exists trg_on_message_inserted on public.messages;
create trigger trg_on_message_inserted
  after insert on public.messages
  for each row execute function public.on_message_inserted();

-- ---------------------------------------------------------------------------
-- 5. Communities, Members, Posts & Moderation Reports
-- ---------------------------------------------------------------------------
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category text not null check (
    category in (
      'institution', 'course', 'technology', 'entrepreneurship', 'business',
      'science', 'sports', 'creative-arts', 'entertainment', 'student-life'
    )
  ),
  type text not null check (type in ('institution', 'course', 'interest')),
  institution text,
  course text,
  cover text not null default 'aurora',
  visibility text not null default 'public' check (visibility in ('public', 'restricted')),
  rules text[] not null default '{}',
  member_count integer not null default 1,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.community_members (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'moderator', 'member')),
  status text not null default 'joined' check (status in ('joined', 'requested', 'blocked')),
  created_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  pinned boolean not null default false,
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.community_post_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('user', 'community', 'community_member', 'message')),
  target_id text not null,
  community_id uuid references public.communities(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

create or replace function public.is_community_member(comm_id uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.community_members cm
    where cm.community_id = comm_id and cm.user_id = uid and cm.status = 'joined'
  );
$$;

create or replace function public.is_community_moderator(comm_id uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.community_members cm
    where cm.community_id = comm_id
      and cm.user_id = uid
      and cm.status = 'joined'
      and cm.role in ('admin', 'moderator')
  );
$$;

create or replace function public.sync_community_member_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid;
begin
  cid := coalesce(new.community_id, old.community_id);
  update public.communities
    set member_count = (
      select count(*) from public.community_members
      where community_id = cid and status = 'joined'
    )
    where id = cid;
  return null;
end;
$$;

drop trigger if exists trg_sync_community_member_count on public.community_members;
create trigger trg_sync_community_member_count
  after insert or update or delete on public.community_members
  for each row execute function public.sync_community_member_count();

create or replace function public.sync_community_post_likes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.community_posts set likes_count = likes_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.community_posts set likes_count = greatest(0, likes_count - 1) where id = old.post_id;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_community_post_likes on public.community_post_likes;
create trigger trg_sync_community_post_likes
  after insert or delete on public.community_post_likes
  for each row execute function public.sync_community_post_likes();

-- ---------------------------------------------------------------------------
-- 6. Notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  category text not null check (
    category in ('followers', 'connections', 'likes', 'comments', 'mentions', 'messages', 'groups')
  ),
  text text not null,
  post_id uuid references public.posts(id) on delete cascade,
  community_id uuid references public.communities(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient_created
  on public.notifications(recipient_id, created_at desc);

-- Trigger notifications for likes, comments, and connection requests
create or replace function public.notify_on_post_like()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  post_owner uuid;
begin
  select author_id into post_owner from public.posts where id = new.post_id;
  if post_owner is not null and post_owner <> new.user_id then
    insert into public.notifications (recipient_id, actor_id, category, text, post_id)
    values (post_owner, new.user_id, 'likes', 'liked your post.', new.post_id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_post_like on public.post_likes;
create trigger trg_notify_post_like
  after insert on public.post_likes
  for each row execute function public.notify_on_post_like();

create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  post_owner uuid;
begin
  select author_id into post_owner from public.posts where id = new.post_id;
  if post_owner is not null and post_owner <> new.author_id then
    insert into public.notifications (recipient_id, actor_id, category, text, post_id)
    values (post_owner, new.author_id, 'comments', 'commented on your post.', new.post_id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_comment on public.comments;
create trigger trg_notify_comment
  after insert on public.comments
  for each row execute function public.notify_on_comment();

create or replace function public.notify_on_connection()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.status = 'requested' then
    insert into public.notifications (recipient_id, actor_id, category, text)
    values (new.addressee_id, new.requester_id, 'connections', 'sent you a connection request.');
  elsif tg_op = 'UPDATE' and old.status = 'requested' and new.status = 'accepted' then
    insert into public.notifications (recipient_id, actor_id, category, text)
    values (new.requester_id, new.addressee_id, 'connections', 'accepted your connection request.');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_connection on public.connections;
create trigger trg_notify_connection
  after insert or update on public.connections
  for each row execute function public.notify_on_connection();

-- ---------------------------------------------------------------------------
-- 7. Enable Row Level Security (RLS) on every table
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.academic_profiles enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_saves enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.connections enable row level security;
alter table public.user_blocks enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_post_likes enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;

-- Profiles & academic profiles
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "academic_profiles_select_authenticated" on public.academic_profiles;
create policy "academic_profiles_select_authenticated" on public.academic_profiles
  for select to authenticated using (true);

drop policy if exists "academic_profiles_insert_own" on public.academic_profiles;
create policy "academic_profiles_insert_own" on public.academic_profiles
  for insert to authenticated with check ((select auth.uid()) = profile_id);

drop policy if exists "academic_profiles_update_own" on public.academic_profiles;
create policy "academic_profiles_update_own" on public.academic_profiles
  for update to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);

-- Posts, likes, saves, comments
drop policy if exists "posts_select_authenticated" on public.posts;
create policy "posts_select_authenticated" on public.posts
  for select to authenticated using (true);

drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own" on public.posts
  for insert to authenticated with check ((select auth.uid()) = author_id);

drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own" on public.posts
  for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_delete_own" on public.posts
  for delete to authenticated using ((select auth.uid()) = author_id);

drop policy if exists "post_likes_select_authenticated" on public.post_likes;
create policy "post_likes_select_authenticated" on public.post_likes
  for select to authenticated using (true);

drop policy if exists "post_likes_insert_own" on public.post_likes;
create policy "post_likes_insert_own" on public.post_likes
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "post_likes_delete_own" on public.post_likes;
create policy "post_likes_delete_own" on public.post_likes
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "post_saves_select_own" on public.post_saves;
create policy "post_saves_select_own" on public.post_saves
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "post_saves_insert_own" on public.post_saves;
create policy "post_saves_insert_own" on public.post_saves
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "post_saves_delete_own" on public.post_saves;
create policy "post_saves_delete_own" on public.post_saves
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "comments_select_authenticated" on public.comments;
create policy "comments_select_authenticated" on public.comments
  for select to authenticated using (true);

drop policy if exists "comments_insert_own" on public.comments;
create policy "comments_insert_own" on public.comments
  for insert to authenticated with check ((select auth.uid()) = author_id);

drop policy if exists "comments_delete_own" on public.comments;
create policy "comments_delete_own" on public.comments
  for delete to authenticated using ((select auth.uid()) = author_id);

drop policy if exists "comment_likes_select_authenticated" on public.comment_likes;
create policy "comment_likes_select_authenticated" on public.comment_likes
  for select to authenticated using (true);

drop policy if exists "comment_likes_insert_own" on public.comment_likes;
create policy "comment_likes_insert_own" on public.comment_likes
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "comment_likes_delete_own" on public.comment_likes;
create policy "comment_likes_delete_own" on public.comment_likes
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Connections & user blocks
drop policy if exists "connections_select_involved" on public.connections;
create policy "connections_select_involved" on public.connections
  for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

drop policy if exists "connections_insert_requester" on public.connections;
create policy "connections_insert_requester" on public.connections
  for insert to authenticated
  with check ((select auth.uid()) = requester_id);

drop policy if exists "connections_update_addressee" on public.connections;
create policy "connections_update_addressee" on public.connections
  for update to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

drop policy if exists "connections_delete_involved" on public.connections;
create policy "connections_delete_involved" on public.connections
  for delete to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

drop policy if exists "user_blocks_manage_own" on public.user_blocks;
create policy "user_blocks_manage_own" on public.user_blocks
  for all to authenticated
  using ((select auth.uid()) = blocker_id)
  with check ((select auth.uid()) = blocker_id);

-- Conversations, participants, messages, reactions
drop policy if exists "conversations_select_participants" on public.conversations;
create policy "conversations_select_participants" on public.conversations
  for select to authenticated
  using (
    created_by = (select auth.uid())
    or public.is_conversation_participant(id, (select auth.uid()))
  );

drop policy if exists "conversations_insert_creator" on public.conversations;
create policy "conversations_insert_creator" on public.conversations
  for insert to authenticated
  with check ((select auth.uid()) = created_by);

drop policy if exists "conversations_update_participants" on public.conversations;
create policy "conversations_update_participants" on public.conversations
  for update to authenticated
  using (public.is_conversation_participant(id, (select auth.uid())));

drop policy if exists "conv_participants_select" on public.conversation_participants;
create policy "conv_participants_select" on public.conversation_participants
  for select to authenticated
  using (public.is_conversation_participant(conversation_id, (select auth.uid())));

drop policy if exists "conv_participants_insert" on public.conversation_participants;
create policy "conv_participants_insert" on public.conversation_participants
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.created_by = (select auth.uid())
    )
  );

drop policy if exists "conv_participants_update_own" on public.conversation_participants;
create policy "conv_participants_update_own" on public.conversation_participants
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "messages_select_participants" on public.messages;
create policy "messages_select_participants" on public.messages
  for select to authenticated
  using (public.is_conversation_participant(conversation_id, (select auth.uid())));

drop policy if exists "messages_insert_sender_participant" on public.messages;
create policy "messages_insert_sender_participant" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.is_conversation_participant(conversation_id, (select auth.uid()))
  );

drop policy if exists "messages_update_participant" on public.messages;
create policy "messages_update_participant" on public.messages
  for update to authenticated
  using (public.is_conversation_participant(conversation_id, (select auth.uid())));

drop policy if exists "message_reactions_select_participants" on public.message_reactions;
create policy "message_reactions_select_participants" on public.message_reactions
  for select to authenticated
  using (
    exists (
      select 1 from public.messages m
      where m.id = message_id
        and public.is_conversation_participant(m.conversation_id, (select auth.uid()))
    )
  );

drop policy if exists "message_reactions_insert_own" on public.message_reactions;
create policy "message_reactions_insert_own" on public.message_reactions
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.messages m
      where m.id = message_id
        and public.is_conversation_participant(m.conversation_id, (select auth.uid()))
    )
  );

drop policy if exists "message_reactions_delete_own" on public.message_reactions;
create policy "message_reactions_delete_own" on public.message_reactions
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Communities, members, posts, reports
drop policy if exists "communities_select_authenticated" on public.communities;
create policy "communities_select_authenticated" on public.communities
  for select to authenticated using (true);

drop policy if exists "communities_insert_creator" on public.communities;
create policy "communities_insert_creator" on public.communities
  for insert to authenticated
  with check ((select auth.uid()) = created_by);

drop policy if exists "communities_update_moderator" on public.communities;
create policy "communities_update_moderator" on public.communities
  for update to authenticated
  using (public.is_community_moderator(id, (select auth.uid())));

drop policy if exists "community_members_select_authenticated" on public.community_members;
create policy "community_members_select_authenticated" on public.community_members
  for select to authenticated using (true);

drop policy if exists "community_members_insert_self_or_creator" on public.community_members;
create policy "community_members_insert_self_or_creator" on public.community_members
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    or public.is_community_moderator(community_id, (select auth.uid()))
  );

drop policy if exists "community_members_update_mod_or_self" on public.community_members;
create policy "community_members_update_mod_or_self" on public.community_members
  for update to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_community_moderator(community_id, (select auth.uid()))
  );

drop policy if exists "community_members_delete_mod_or_self" on public.community_members;
create policy "community_members_delete_mod_or_self" on public.community_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_community_moderator(community_id, (select auth.uid()))
  );

drop policy if exists "community_posts_select_authenticated" on public.community_posts;
create policy "community_posts_select_authenticated" on public.community_posts
  for select to authenticated using (true);

drop policy if exists "community_posts_insert_member" on public.community_posts;
create policy "community_posts_insert_member" on public.community_posts
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and public.is_community_member(community_id, (select auth.uid()))
  );

drop policy if exists "community_posts_update_mod_or_author" on public.community_posts;
create policy "community_posts_update_mod_or_author" on public.community_posts
  for update to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_community_moderator(community_id, (select auth.uid()))
  );

drop policy if exists "community_post_likes_select" on public.community_post_likes;
create policy "community_post_likes_select" on public.community_post_likes
  for select to authenticated using (true);

drop policy if exists "community_post_likes_manage_own" on public.community_post_likes;
create policy "community_post_likes_manage_own" on public.community_post_likes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()));

drop policy if exists "reports_select_own" on public.reports;
create policy "reports_select_own" on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()));

-- Notifications
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (recipient_id = (select auth.uid()));

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

