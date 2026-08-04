CREATE TABLE tour_photos (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id       uuid NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  storage_path  text NOT NULL,
  sort_order    int  NOT NULL DEFAULT 0,
  is_cover      boolean NOT NULL DEFAULT false,
  created_at    timestamptz DEFAULT now()
);

ALTER TABLE tour_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tour_photos: public read" ON tour_photos
  FOR SELECT USING (true);

CREATE POLICY "tour_photos: guide manage own tours" ON tour_photos
  FOR ALL USING (
    EXISTS (SELECT 1 FROM tours WHERE tours.id = tour_id AND tours.guide_id = auth.uid())
  );

CREATE POLICY "tour_photos: admin full" ON tour_photos
  FOR ALL USING (current_user_role() = 'admin');

-- Allow guides to upload to tours/{communitySlug}/ paths in the gallery bucket
CREATE POLICY "storage gallery: guide tour photo upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'gallery' AND
    auth.role() = 'authenticated' AND
    split_part(name, '/', 1) = 'tours' AND
    EXISTS (
      SELECT 1 FROM page_permissions pp
      WHERE pp.profile_id = auth.uid()
        AND pp.page_slug = split_part(name, '/', 2)
    )
  );
