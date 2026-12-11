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
