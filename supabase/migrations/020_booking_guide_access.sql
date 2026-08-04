-- 020: guide access to bookings + admin write + contact event tracking
-- Run in Supabase SQL editor.

-- ── Admins can update and delete bookings ────────────────────────────────────
DROP POLICY IF EXISTS "bookings: admin update" ON bookings;
CREATE POLICY "bookings: admin update" ON bookings
  FOR UPDATE USING (current_user_role() = 'admin')
  WITH CHECK (current_user_role() = 'admin');

DROP POLICY IF EXISTS "bookings: admin delete" ON bookings;
CREATE POLICY "bookings: admin delete" ON bookings
  FOR DELETE USING (current_user_role() = 'admin');

-- ── Guides can read bookings for their managed communities ───────────────────
DROP POLICY IF EXISTS "bookings: guide read" ON bookings;
CREATE POLICY "bookings: guide read" ON bookings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM page_permissions
      WHERE profile_id = auth.uid()
        AND page_slug = community_slug
    )
  );

-- ── Guides can update and delete bookings for their managed communities ──────
DROP POLICY IF EXISTS "bookings: guide update" ON bookings;
CREATE POLICY "bookings: guide update" ON bookings
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM page_permissions
      WHERE profile_id = auth.uid()
        AND page_slug = community_slug
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM page_permissions
      WHERE profile_id = auth.uid()
        AND page_slug = community_slug
    )
  );

DROP POLICY IF EXISTS "bookings: guide delete" ON bookings;
CREATE POLICY "bookings: guide delete" ON bookings
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM page_permissions
      WHERE profile_id = auth.uid()
        AND page_slug = community_slug
    )
  );

-- ── Contact events table (tracks WhatsApp / email button clicks) ─────────────
CREATE TABLE IF NOT EXISTS contact_events (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  community_slug TEXT        NOT NULL,
  tour_id        UUID        REFERENCES tours(id) ON DELETE CASCADE,
  event_type     TEXT        NOT NULL CHECK (event_type IN ('whatsapp', 'email')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE contact_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contact_events: public insert" ON contact_events;
CREATE POLICY "contact_events: public insert" ON contact_events
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "contact_events: admin read" ON contact_events;
CREATE POLICY "contact_events: admin read" ON contact_events
  FOR SELECT USING (current_user_role() = 'admin');

DROP POLICY IF EXISTS "contact_events: guide read" ON contact_events;
CREATE POLICY "contact_events: guide read" ON contact_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM page_permissions
      WHERE profile_id = auth.uid()
        AND page_slug = contact_events.community_slug
    )
  );

-- Verify
SELECT policyname, cmd FROM pg_policies WHERE tablename IN ('bookings','contact_events') ORDER BY tablename, policyname;
