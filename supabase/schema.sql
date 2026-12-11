-- The Wall: one Order per device per Day. Gameplay never touches the database.
create table if not exists orders (
  id          bigint generated always as identity primary key,
  day         date        not null,
  device_id   uuid        not null,
  nickname    text        not null check (char_length(nickname) between 1 and 16),
  items       text[]      not null check (cardinality(items) <= 20),
  total       int         not null check (total between 0 and 70),
  created_at  timestamptz not null default now(),
  unique (day, device_id)
);

create index if not exists orders_day_recent on orders (day, created_at desc);

-- RLS on with no policies: the public anon key can do nothing. Only the server, using the
-- service role, reads and writes, so the Wall is always read through the CDN-cached API.
alter table orders enable row level security;

-- v1.1: run stats shown when a Wall bubble is popped (built server-side from the signed run log).
alter table orders add column if not exists run jsonb;

-- v2: accounts. A player's wallet and Buddy persist across days. Passwords are salted scrypt hashes.
-- Same lockdown as orders: RLS on, no policies, only the server's service role touches it.
create table if not exists players (
  id           uuid        primary key default gen_random_uuid(),
  username     text        not null check (char_length(username) between 3 and 16),
  username_key text        not null unique, -- lowercase, so "Fry" and "fry" are one account
  salt         text        not null,
  hash         text        not null,
  cash         int         not null default 0 check (cash >= 0),
  buddy        jsonb       not null default '{"weight":80,"fed":[]}',
  last_day     date,       -- the last Day this player finished; stops a Day paying out twice
  fails        int         not null default 0,
  locked_until timestamptz,
  created_at   timestamptz not null default now()
);
alter table players enable row level security;
