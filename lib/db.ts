import { createClient, SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
export const getDb = () =>
  (client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  }));

/*
Run in Supabase SQL editor:

create table posts (
  id uuid primary key default gen_random_uuid(),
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
*/
