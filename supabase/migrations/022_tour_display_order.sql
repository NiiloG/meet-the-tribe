-- Custom ordering for tours within a community.
-- Before this, both the public site and the admin listed tours by created_at,
-- so the order was fixed at creation time and could not be changed.

ALTER TABLE tours
  ADD COLUMN IF NOT EXISTS display_order int NOT NULL DEFAULT 0;

-- Backfill so the existing created_at order is preserved as the starting point
-- instead of every tour collapsing to 0 and ordering arbitrarily.
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY community_id ORDER BY created_at) AS rn
  FROM tours
)
UPDATE tours t
SET display_order = r.rn
FROM ranked r
WHERE t.id = r.id;

CREATE INDEX IF NOT EXISTS tours_display_order_idx
  ON tours (community_id, display_order);
