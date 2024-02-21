/**
 * Where uploaded files live on disk.
 *
 * Every file the API stores goes to one of three folders of
 * `config.storageDir` (STORAGE_DIR): documents and submissions in uploads/,
 * MOOC videos in videos/ and their thumbnails in img/, profile pictures in
 * avatars/. Their URLs ("/uploads/x.pdf") are the path relative to that
 * folder.
 */
const fs = require("fs");
const path = require("path");
const config = require("../config");

const STORAGE_DIR = config.storageDir;
const UPLOAD_DIR = path.join(STORAGE_DIR, "uploads");
const VIDEO_DIR = path.join(STORAGE_DIR, "videos");
const IMG_DIR = path.join(STORAGE_DIR, "img");
const AVATAR_DIR = path.join(STORAGE_DIR, "avatars");

/** The folders of course files, served to the users of their module, by URL prefix. */
const FOLDERS = ["uploads", "videos", "img"];

// make sure every storage folder exists (a fresh volume is empty)
for (const dir of [UPLOAD_DIR, VIDEO_DIR, IMG_DIR, AVATAR_DIR]) fs.mkdirSync(dir, { recursive: true });

module.exports = { STORAGE_DIR, UPLOAD_DIR, VIDEO_DIR, IMG_DIR, AVATAR_DIR, FOLDERS };
