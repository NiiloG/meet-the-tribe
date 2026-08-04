-- Tour detail columns: hero image, included items, packables
ALTER TABLE tours
  ADD COLUMN IF NOT EXISTS image_path   TEXT,
  ADD COLUMN IF NOT EXISTS included_en  TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS included_es  TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS packables_en TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS packables_es TEXT NOT NULL DEFAULT '';

-- Allow authenticated staff to upload tour images into the gallery bucket under tours/ prefix
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'objects'
      AND schemaname = 'storage'
      AND policyname = 'staff can upload tour images'
  ) THEN
    CREATE POLICY "staff can upload tour images" ON storage.objects
      FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'gallery' AND name LIKE 'tours/%');

    CREATE POLICY "staff can delete tour images" ON storage.objects
      FOR DELETE TO authenticated
      USING (bucket_id = 'gallery' AND name LIKE 'tours/%');
  END IF;
END $$;
