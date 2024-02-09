-- 006 - MOOC thumbnails.
-- URL of the image extracted from the video ("/img/<video file>.png"),
-- filled in once ffmpeg has generated it; NULL until then or on failure.

ALTER TABLE moocs ADD COLUMN thumbnail VARCHAR(500) NULL;
