CREATE TABLE gallery_videos (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_slug   text NOT NULL,
  youtube_id  text NOT NULL,
  caption_en  text NOT NULL DEFAULT '',
  caption_es  text NOT NULL DEFAULT '',
  sort_order  int  NOT NULL DEFAULT 0,
  created_at  timestamptz DEFAULT now()
);

ALTER TABLE gallery_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "gallery_videos: public read" ON gallery_videos
  FOR SELECT USING (true);

CREATE POLICY "gallery_videos: admin full" ON gallery_videos
  FOR ALL USING (current_user_role() = 'admin');
