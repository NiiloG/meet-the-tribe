-- 021: add structured start_date / end_date to bookings
-- Run in Supabase SQL editor.
-- travel_dates (text) is kept for backward compat display.

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date   DATE;

-- Index for fast calendar + blocking queries
CREATE INDEX IF NOT EXISTS bookings_dates_idx
  ON bookings (community_slug, start_date, end_date)
  WHERE start_date IS NOT NULL;
