-- Community member / host profiles
CREATE TABLE IF NOT EXISTS community_members (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  name         TEXT NOT NULL DEFAULT '',
  role_en      TEXT NOT NULL DEFAULT '',
  role_es      TEXT NOT NULL DEFAULT '',
  bio_en       TEXT NOT NULL DEFAULT '',
  bio_es       TEXT NOT NULL DEFAULT '',
  image_path   TEXT,
  active       BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE community_members ENABLE ROW LEVEL SECURITY;

-- Everyone can read active members
CREATE POLICY "public_read_members"
  ON community_members FOR SELECT
  USING (active = TRUE);

-- Authenticated staff can read all (including inactive)
CREATE POLICY "staff_read_all_members"
  ON community_members FOR SELECT
  TO authenticated
  USING (TRUE);

-- Authenticated staff can insert/update/delete
CREATE POLICY "staff_write_members"
  ON community_members FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);
