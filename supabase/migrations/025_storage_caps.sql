-- Bound storage growth so it can be calculated rather than guessed.
--
-- Two halves: a server-side per-file size limit (the 5 MB checks in the app are
-- client-side JavaScript and can simply be skipped), and row-count caps so the
-- number of files per community is finite. gallery_photos already had a cap of
-- 12 from 002_admin.sql; the other media tables had none.

-- ── 1. Per-file limits on the public bucket ──────────────────────────────────
-- 25 MB covers the hero video; photos are additionally capped by the app and by
-- compression before upload. allowed_mime_types matters because the bucket is
-- public: SVG/HTML served from the storage domain is an XSS vector.
UPDATE storage.buckets
SET
  file_size_limit    = 26214400,  -- 25 MB
  allowed_mime_types = ARRAY[
    'image/jpeg','image/png','image/webp','image/avif',
    'video/mp4','video/webm'
  ]
WHERE id = 'gallery';

-- ── 2. Photos per tour (max 4 + the cover held on tours.image_path) ──────────
CREATE OR REPLACE FUNCTION enforce_tour_photo_cap()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT count(*) FROM tour_photos WHERE tour_id = NEW.tour_id) >= 4 THEN
    RAISE EXCEPTION 'tour_photo_cap_reached: maximum 4 photos per tour';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tour_photo_cap ON tour_photos;
CREATE TRIGGER tour_photo_cap
  BEFORE INSERT ON tour_photos
  FOR EACH ROW EXECUTE FUNCTION enforce_tour_photo_cap();

-- ── 3. Tours per community (max 8) ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION enforce_tour_cap()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT count(*) FROM tours WHERE community_id = NEW.community_id) >= 8 THEN
    RAISE EXCEPTION 'tour_cap_reached: maximum 8 tours per community';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tour_cap ON tours;
CREATE TRIGGER tour_cap
  BEFORE INSERT ON tours
  FOR EACH ROW EXECUTE FUNCTION enforce_tour_cap();

-- ── 4. Members per community (max 12) ────────────────────────────────────────
CREATE OR REPLACE FUNCTION enforce_member_cap()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT count(*) FROM community_members WHERE community_id = NEW.community_id) >= 12 THEN
    RAISE EXCEPTION 'member_cap_reached: maximum 12 members per community';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS member_cap ON community_members;
CREATE TRIGGER member_cap
  BEFORE INSERT ON community_members
  FOR EACH ROW EXECUTE FUNCTION enforce_member_cap();

-- ── 5. Gallery videos per page (max 6) ───────────────────────────────────────
-- These are YouTube embeds and cost no storage, but an unbounded list would
-- still bloat the page.
CREATE OR REPLACE FUNCTION enforce_gallery_video_cap()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT count(*) FROM gallery_videos WHERE page_slug = NEW.page_slug) >= 6 THEN
    RAISE EXCEPTION 'video_cap_reached: maximum 6 videos per page';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS gallery_video_cap ON gallery_videos;
CREATE TRIGGER gallery_video_cap
  BEFORE INSERT ON gallery_videos
  FOR EACH ROW EXECUTE FUNCTION enforce_gallery_video_cap();

-- ── 6. Thumbnail path alongside each stored photo ────────────────────────────
ALTER TABLE gallery_photos ADD COLUMN IF NOT EXISTS thumb_path TEXT;
ALTER TABLE tour_photos    ADD COLUMN IF NOT EXISTS thumb_path TEXT;
