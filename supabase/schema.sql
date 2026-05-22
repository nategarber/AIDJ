-- Run this in your Supabase SQL editor (supabase.com → your project → SQL Editor)

-- Artists
create table artists (
  id          text primary key,  -- Spotify artist ID
  name        text not null,
  genres      text[] default '{}',
  image_url   text,
  updated_at  timestamptz default now()
);

-- Albums
create table albums (
  id          text primary key,  -- Spotify album ID
  name        text not null,
  image_url   text,
  release_date text
);

-- Tracks
create table tracks (
  id          text primary key,  -- Spotify track ID
  name        text not null,
  duration_ms integer not null,
  popularity  integer,
  album_id    text references albums(id),
  preview_url text
);

-- Links tracks to their artists (many-to-many)
create table track_artists (
  track_id    text references tracks(id),
  artist_id   text references artists(id),
  primary key (track_id, artist_id)
);

-- Every play event — the core table everything is computed from
create table plays (
  id          uuid primary key default gen_random_uuid(),
  user_id     text not null,         -- Spotify user ID (supports multi-user later)
  track_id    text references tracks(id),
  played_at   timestamptz not null,
  ms_played   integer,               -- null for GDPR imports that lack this field
  source      text not null check (source in ('poll', 'gdpr')),
  unique (user_id, track_id, played_at)  -- prevents duplicates
);

-- Index for all the queries we'll run
create index plays_user_played_at on plays (user_id, played_at desc);
create index plays_user_track on plays (user_id, track_id);

-- Spotify tokens (one row per user)
create table spotify_tokens (
  user_id       text primary key,
  access_token  text not null,
  refresh_token text not null,
  expires_at    bigint not null,      -- unix ms timestamp
  updated_at    timestamptz default now()
);
