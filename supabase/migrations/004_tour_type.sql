-- Add tour_type to categorise tours into day adventures vs multi-day expeditions
ALTER TABLE tours
  ADD COLUMN IF NOT EXISTS tour_type TEXT NOT NULL DEFAULT 'day'
    CHECK (tour_type IN ('day', 'expedition'));
