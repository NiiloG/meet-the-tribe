-- Editable section text overrides per community
CREATE TABLE IF NOT EXISTS page_sections (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  section_id   TEXT NOT NULL,
  title_en     TEXT,
  title_es     TEXT,
  body_en      TEXT,
  body_es      TEXT,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(community_id, section_id)
);

ALTER TABLE page_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_read_page_sections"
  ON page_sections FOR SELECT USING (TRUE);

CREATE POLICY "staff_write_page_sections"
  ON page_sections FOR ALL TO authenticated
  USING (TRUE) WITH CHECK (TRUE);
