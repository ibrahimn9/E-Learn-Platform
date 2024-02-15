jest.mock("../../models/mooc.model", () => ({
  markReady: jest.fn().mockResolvedValue(),
  markFailed: jest.fn().mockResolvedValue(),
}));

const fs = require("fs");
const path = require("path");
const ffmpegPath = String(require("ffmpeg-static"));
const { execFileSync } = require("child_process");
const Mooc = require("../../models/mooc.model");
const { VIDEO_DIR, IMG_DIR } = require("../../middlewares/multer");
const { processVideo, parseTimemark } = require("../../jobs/videoProcessor");

describe("parseTimemark", () => {
  test.each([
    ["00:00:04.05", 4.05],
    ["01:02:03", 3723],
    ["n/a", null],
    [undefined, null],
  ])("%s -> %s", (value, seconds) => {
    expect(parseTimemark(value)).toBe(seconds);
  });
});

describe("processVideo", () => {
  const name = `test-${process.pid}-${Date.now()}`;
  const created = [];

  afterAll(() => {
    for (const file of created) fs.rmSync(file, { force: true });
  });

  test("transcodes a 1080p AVI to a 720p MP4 with a thumbnail", async () => {
    const input = path.join(VIDEO_DIR, `${name}.avi`);
    // a 2 second test pattern, generated with the bundled ffmpeg
    execFileSync(ffmpegPath, [
      "-loglevel", "error", "-y",
      "-f", "lavfi", "-i", "testsrc=size=1920x1080:rate=25",
      "-f", "lavfi", "-i", "sine=frequency=440",
      "-t", "2", "-c:v", "mpeg4", "-c:a", "mp3", input,
    ]);
    const output = path.join(VIDEO_DIR, `${name}.mp4`);
    const thumb = path.join(IMG_DIR, `${name}.mp4.png`);
    created.push(input, output, thumb);

    await processVideo({ moocId: 42, filename: `${name}.avi` });

    expect(fs.existsSync(input)).toBe(false);
    expect(fs.existsSync(output)).toBe(true);
    expect(fs.existsSync(thumb)).toBe(true);
    // PNG header: width is the big-endian uint32 at byte 16
    expect(fs.readFileSync(thumb).readUInt32BE(16)).toBe(720);
    expect(Mooc.markReady).toHaveBeenCalledWith(42, {
      link: `/videos/${name}.mp4`,
      thumbnail: `/img/${name}.mp4.png`,
      durationSeconds: 2,
    });
    // ffmpeg prints the stream details of its input on stderr
    let probe = "";
    try {
      execFileSync(ffmpegPath, ["-hide_banner", "-i", output], { stdio: "pipe" });
    } catch (err) {
      probe = err.stderr.toString();
    }
    expect(probe).toMatch(/Video: h264/);
    expect(probe).toMatch(/1280x720/);
    expect(probe).toMatch(/Audio: aac/);
  }, 60000);

  test("a file that is not a video marks the MOOC failed", async () => {
    const broken = path.join(VIDEO_DIR, `${name}-broken.mp4`);
    fs.writeFileSync(broken, Buffer.alloc(4096, 7));
    created.push(broken);

    await expect(processVideo({ moocId: 43, filename: `${name}-broken.mp4` })).rejects.toThrow();
    expect(Mooc.markFailed).toHaveBeenCalledWith(43, "The video could not be processed");
    expect(fs.existsSync(path.join(VIDEO_DIR, `${name}-broken.processing.mp4`))).toBe(false);
  }, 60000);
});
