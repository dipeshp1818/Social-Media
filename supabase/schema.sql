-- Run once in Supabase → SQL Editor.

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brief text default '',
  handles jsonb default '[]',      -- [{ id, platform, username, url }]
  review jsonb,                    -- latest AI review
  reviewed_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete set null,
  topic text,
  caption text,
  hashtags text[],
  image_urls text[],
  status text default 'draft',      -- draft | approved | published | failed
  scheduled_at timestamptz,
  ig_media_id text,
  error text,
  created_at timestamptz default now()
);

-- Added for competitors, idea bank and saved calendars (safe to run again):
alter table projects add column if not exists competitors jsonb default '[]';
alter table projects add column if not exists competitor_report jsonb;
alter table projects add column if not exists ideas jsonb default '[]';
alter table projects add column if not exists calendars jsonb default '{}';

-- If you created `posts` earlier without project_id:
alter table posts add column if not exists project_id uuid references projects(id) on delete set null;

-- The app uses the service-role key on the server only. Keep the tables closed to the public:
alter table projects enable row level security;
alter table posts enable row level security;
