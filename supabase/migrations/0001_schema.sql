-- Rooted · multi-user schema (versioned migration 0001)
-- Auth: Supabase Auth (auth.users). Storyteller "people" are separate from logins.

create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------- profiles
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  elder boolean not null default false,
  locale text not null default 'en',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- families
create table if not exists families (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  zh text not null default '',
  colour text not null default '#5e2c26',
  demo boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists family_members (
  family_id uuid not null references families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  created_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

create table if not exists family_invites (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references families(id) on delete cascade,
  code text not null unique,
  created_by uuid references auth.users(id) on delete set null,
  uses_left integer not null default 5,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- people (storytellers; no login required)
create table if not exists people (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references families(id) on delete cascade,
  call_name text not null,           -- what the family calls them, e.g. "Ah Ma"
  full_name text not null default '',
  zh_name text not null default '',
  born_year integer,
  languages text not null default '',
  relation text not null default '',
  generation integer not null default 0,
  place text not null default '',
  spouse_id uuid references people(id),
  parent_id uuid references people(id),
  demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists person_memories (
  id uuid primary key default uuid_generate_v4(),
  person_id uuid not null references people(id) on delete cascade,
  by_name text not null default '',
  text text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- stories / chapters
create table if not exists stories (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references families(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft','published')),
  title text not null default 'Untitled story',
  year integer,
  today boolean not null default false,
  place text not null default '',
  scene text not null default 'generic',
  original text not null default '',     -- storyteller's exact words, never AI-edited
  summary text not null default '',
  en text not null default '',
  ms text not null default '',
  ai_source text not null default '',
  origin text not null default 'call',
  by_name text not null default '',
  script_source text not null default '', -- 'content/ah_ma_stories.md' for the nine original scripts
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists story_topics (
  story_id uuid not null references stories(id) on delete cascade,
  topic_id text not null,
  primary key (story_id, topic_id)
);

-- ---------------------------------------------------------------- questions
create table if not exists questions (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references families(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 1000),
  by_name text not null default 'Family',
  topic_ids text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','dismissed','answered')),
  answer_story uuid references stories(id) on delete set null,
  deferred_until timestamptz,
  sample boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- conversation sessions
create table if not exists sessions (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references families(id) on delete cascade,
  person_id uuid not null references people(id) on delete cascade,
  question uuid references questions(id) on delete set null,
  question_decision text check (question_decision in ('accept','later','dismiss','chat')),
  mode text not null default 'new' check (mode in ('new','continue','more')),
  status text not null default 'active' check (status in ('active','saved','discarded')),
  memory text not null default '',
  topic text not null default '',
  lang text not null default '',
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists session_messages (
  id bigserial primary key,
  session_id uuid not null references sessions(id) on delete cascade,
  role text not null check (role in ('ai','me')),
  text text not null,
  at timestamptz not null default now()
);

create table if not exists recordings (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid not null references sessions(id) on delete cascade,
  seg integer not null default 0,
  storage_path text not null,            -- private bucket 'recordings', path <session>/<seg>.<ext>
  mime text not null default 'audio/webm',
  bytes integer not null default 0,
  final boolean not null default false,
  created_at timestamptz not null default now(),
  unique (session_id, seg)
);

create table if not exists photos (
  id uuid primary key default uuid_generate_v4(),
  family_id uuid not null references families(id) on delete cascade,
  person_id uuid references people(id) on delete cascade,
  story_id uuid references stories(id) on delete cascade,
  storage_path text not null,            -- private bucket 'photos'
  mime text not null default 'image/jpeg',
  label text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- indexes
create index if not exists idx_family_members_user on family_members(user_id);
create index if not exists idx_people_family on people(family_id);
create index if not exists idx_stories_family_person on stories(family_id, person_id);
create index if not exists idx_questions_family_person on questions(family_id, person_id);
create index if not exists idx_sessions_family_person on sessions(family_id, person_id);

-- ---------------------------------------------------------------- updated_at trigger
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_stories_updated on stories;
create trigger trg_stories_updated before update on stories for each row execute function set_updated_at();
drop trigger if exists trg_sessions_updated on sessions;
create trigger trg_sessions_updated before update on sessions for each row execute function set_updated_at();

-- ---------------------------------------------------------------- RLS
alter table profiles enable row level security;
alter table families enable row level security;
alter table family_members enable row level security;
alter table family_invites enable row level security;
alter table people enable row level security;
alter table person_memories enable row level security;
alter table stories enable row level security;
alter table story_topics enable row level security;
alter table questions enable row level security;
alter table sessions enable row level security;
alter table session_messages enable row level security;
alter table recordings enable row level security;
alter table photos enable row level security;

-- helper: families the current user belongs to
create or replace function is_family_member(fid uuid) returns boolean
language sql security definer stable as $$
  select exists (select 1 from family_members m where m.family_id = fid and m.user_id = auth.uid());
$$;

create policy "profiles readable in own families" on profiles for select
  using (id = auth.uid() or exists (
    select 1 from family_members m1 join family_members m2 on m1.family_id = m2.family_id
    where m1.user_id = auth.uid() and m2.user_id = profiles.id));
create policy "own profile update" on profiles for update using (id = auth.uid());
create policy "own profile insert" on profiles for insert with check (id = auth.uid());

create policy "families of membership" on families for select using (is_family_member(id));
create policy "create family" on families for insert with check (created_by = auth.uid());
create policy "update own family" on families for update using (
  exists (select 1 from family_members m where m.family_id = id and m.user_id = auth.uid() and m.role = 'owner'));

create policy "membership visible to members" on family_members for select using (is_family_member(family_id));
create policy "join via invite handled by backend" on family_members for insert with check (user_id = auth.uid());

create policy "invites visible to members" on family_invites for select using (is_family_member(family_id));
create policy "members create invites" on family_invites for insert with check (is_family_member(family_id));

create policy "people in member families" on people for all using (is_family_member(family_id)) with check (is_family_member(family_id));
create policy "memories in member families" on person_memories for all
  using (exists (select 1 from people p where p.id = person_id and is_family_member(p.family_id)))
  with check (exists (select 1 from people p where p.id = person_id and is_family_member(p.family_id)));
create policy "stories in member families" on stories for all using (is_family_member(family_id)) with check (is_family_member(family_id));
create policy "story topics in member families" on story_topics for all
  using (exists (select 1 from stories s where s.id = story_id and is_family_member(s.family_id)))
  with check (exists (select 1 from stories s where s.id = story_id and is_family_member(s.family_id)));
create policy "questions in member families" on questions for all using (is_family_member(family_id)) with check (is_family_member(family_id));
create policy "sessions in member families" on sessions for all using (is_family_member(family_id)) with check (is_family_member(family_id));
create policy "messages via session" on session_messages for all
  using (exists (select 1 from sessions s where s.id = session_id and is_family_member(s.family_id)))
  with check (exists (select 1 from sessions s where s.id = session_id and is_family_member(s.family_id)));
create policy "recordings via session" on recordings for all
  using (exists (select 1 from sessions s where s.id = session_id and is_family_member(s.family_id)))
  with check (exists (select 1 from sessions s where s.id = session_id and is_family_member(s.family_id)));
create policy "photos in member families" on photos for all using (is_family_member(family_id)) with check (is_family_member(family_id));
