-- Add perfect_for (bilingual) and schedule (time slot) to tours
ALTER TABLE tours
  ADD COLUMN IF NOT EXISTS perfect_for_en TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS perfect_for_es TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS schedule       TEXT;
