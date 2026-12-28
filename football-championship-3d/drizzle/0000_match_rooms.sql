CREATE TABLE IF NOT EXISTS football_rooms (
  code TEXT PRIMARY KEY NOT NULL,
  host_key TEXT NOT NULL,
  guest_key TEXT,
  settings TEXT NOT NULL,
  host_packet TEXT,
  guest_packet TEXT,
  host_seen INTEGER NOT NULL,
  guest_seen INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL,
  closed INTEGER NOT NULL DEFAULT 0
);
