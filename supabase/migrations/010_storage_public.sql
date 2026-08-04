-- Make the gallery storage bucket public so photos are visible without auth
INSERT INTO storage.buckets (id, name, public)
VALUES ('gallery', 'gallery', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Belt-and-suspenders: also allow public SELECT via RLS
CREATE POLICY IF NOT EXISTS "public_read_gallery"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'gallery');
