/**
 * Turns an uploaded video into a web-ready MOOC:
 *   1. transcode to H.264/AAC MP4, at most 720p, with the index at the
 *      start of the file (playback starts before the download ends),
 *   2. extract a thumbnail at 10% of the video,
 *   3. record the new file, the thumbnail and the duration, and mark the
 *      MOOC "ready" (or "failed" with the reason).
 */
const fs = require("fs");
const path = require("path");
const ffmpegStatic = require("ffmpeg-static");
const ffmpeg = require("fluent-ffmpeg");
const Mooc = require("../models/mooc.model");
const { VIDEO_DIR, IMG_DIR } = require("../middlewares/multer");
const logger = require("../utils/logger");

ffmpeg.setFfmpegPath(ffmpegStatic);

/** "00:01:02.50" -> 62.5 */
const parseTimemark = (value) => {
  const match = /^(\d+):(\d{2}):(\d{2}(?:\.\d+)?)$/.exec(String(value || "").trim());
  if (!match) return null;
  const [, h, m, s] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
};

/** Transcodes `input` to `output`; resolves with the duration in seconds. */
const transcode = (input, output) =>
  new Promise((resolve, reject) => {
    let duration = null;
    ffmpeg(input)
      .videoCodec("libx264")
      .audioCodec("aac")
      .outputOptions([
        "-preset veryfast",
        "-crf 23",
        "-pix_fmt yuv420p",
        // at most 1280x720, keeping the ratio and even dimensions
        "-vf scale='min(1280,iw)':'min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
        "-movflags +faststart",
      ])
      .format("mp4")
      .on("codecData", (data) => {
        duration = parseTimemark(data.duration);
      })
      .on("end", () => resolve(duration))
      .on("error", reject)
      .save(output);
  });

/**
 * Writes a PNG thumbnail of `video` in IMG_DIR, taken at 10% of its
 * duration. The duration comes from the transcode, so ffprobe (which
 * ffmpeg-static does not ship) is never needed.
 */
const thumbnail = (video, filename, duration) =>
  new Promise((resolve, reject) => {
    ffmpeg(video)
      .seekInput(duration ? duration * 0.1 : 0)
      .frames(1)
      .size("720x?")
      .on("end", resolve)
      .on("error", reject)
      .save(path.join(IMG_DIR, filename));
  });

/**
 * @param {{ moocId: number, filename: string }} job  the uploaded file, in VIDEO_DIR
 */
const processVideo = async ({ moocId, filename }) => {
  const input = path.join(VIDEO_DIR, filename);
  const base = path.parse(filename).name;
  const finalName = `${base}.mp4`;
  const partial = path.join(VIDEO_DIR, `${base}.processing.mp4`);
  const log = logger.child({ moocId });
  try {
    log.info("Video processing started");
    const duration = await transcode(input, partial);
    if (input !== path.join(VIDEO_DIR, finalName)) await fs.promises.unlink(input).catch(() => {});
    await fs.promises.rename(partial, path.join(VIDEO_DIR, finalName));

    const thumbnailName = `${finalName}.png`;
    await thumbnail(path.join(VIDEO_DIR, finalName), thumbnailName, duration);

    await Mooc.markReady(moocId, {
      link: `/videos/${finalName}`,
      thumbnail: `/img/${thumbnailName}`,
      durationSeconds: duration === null ? null : Math.round(duration),
    });
    log.info({ duration }, "Video processing finished");
  } catch (err) {
    await fs.promises.unlink(partial).catch(() => {});
    log.error({ err }, "Video processing failed");
    await Mooc.markFailed(moocId, "The video could not be processed").catch((dbErr) =>
      log.error({ err: dbErr }, "Recording the failure failed")
    );
    throw err;
  }
};

module.exports = { processVideo, parseTimemark };
