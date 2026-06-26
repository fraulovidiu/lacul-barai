-- Run this once against your Neon / Vercel Postgres database (DATABASE_URL).
CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  spot INTEGER NOT NULL,
  date DATE NOT NULL,
  time TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  fishermen INTEGER NOT NULL DEFAULT 1,
  visitors INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | confirmed | cancelled
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One active (non-cancelled) booking per spot per date.
CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_spot_date
  ON bookings (date, spot)
  WHERE status <> 'cancelled';

-- Migration for an already-deployed table (safe to re-run):
-- ALTER TABLE bookings ADD COLUMN IF NOT EXISTS fishermen INTEGER NOT NULL DEFAULT 1;
-- ALTER TABLE bookings ADD COLUMN IF NOT EXISTS visitors INTEGER NOT NULL DEFAULT 0;
-- ALTER TABLE bookings DROP COLUMN IF EXISTS people;
