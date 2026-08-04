CREATE TABLE contact_inquiries (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  subject    TEXT NOT NULL DEFAULT 'other',
  message    TEXT NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE contact_inquiries ENABLE ROW LEVEL SECURITY;

-- Anyone can submit a contact form (no auth required)
CREATE POLICY "contact: public insert" ON contact_inquiries
  FOR INSERT WITH CHECK (true);

-- Only admins can read submissions
CREATE POLICY "contact: admin read" ON contact_inquiries
  FOR SELECT USING (current_user_role() = 'admin');
