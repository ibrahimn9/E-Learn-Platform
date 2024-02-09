const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const ApiError = require("../utils/ApiError");

const UPLOAD_DIR = path.join(__dirname, "..", "public", "uploads");
const VIDEO_DIR = path.join(__dirname, "..", "public", "videos");
const IMG_DIR = path.join(__dirname, "..", "public", "img");
// make sure every storage folder exists (they are not all tracked by git)
for (const dir of [UPLOAD_DIR, VIDEO_DIR, IMG_DIR]) fs.mkdirSync(dir, { recursive: true });
const MB = 1024 * 1024;

/** Allowed extensions per upload kind. */
const FILE_TYPES = {
	document: [
		".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".odt", ".odp",
		".txt", ".md", ".zip", ".rar", ".7z", ".png", ".jpg", ".jpeg",
	],
	csv: [".csv"],
	video: [".mp4", ".webm", ".mkv", ".mov", ".avi"],
};

const diskStorage = (directory, prefix = "") =>
	multer.diskStorage({
		destination: (req, file, callback) => callback(null, directory),
		// Never trust the client file name: it may contain path separators.
		filename: (req, file, callback) => {
			const ext = path.extname(file.originalname).toLowerCase();
			callback(null, `${prefix}${Date.now()}-${crypto.randomUUID()}${ext}`);
		},
	});

/**
 * Creates a multer instance accepting a single kind of file.
 * @param {keyof FILE_TYPES} kind
 * @param {number} maxSizeMb
 * @param {string} [directory] destination folder
 * @param {string} [prefix] file name prefix
 */
const createUpload = (kind, maxSizeMb, directory = UPLOAD_DIR, prefix = "") =>
	multer({
		storage: diskStorage(directory, prefix),
		limits: { fileSize: maxSizeMb * MB, files: 1 },
		fileFilter: (req, file, callback) => {
			const ext = path.extname(file.originalname).toLowerCase();
			if (!FILE_TYPES[kind].includes(ext)) {
				return callback(
					new ApiError(
						`File type not allowed. Allowed: ${FILE_TYPES[kind].join(", ")}`,
						400
					)
				);
			}
			callback(null, true);
		},
	});

// Course documents, assignment statements and student submissions
const upload = createUpload("document", 25);
// Account imports
const csvUpload = createUpload("csv", 2);
// MOOC videos are streamed to disk, never buffered in memory
const videoUpload = createUpload("video", 500, VIDEO_DIR, "mooc-");

module.exports = { upload, csvUpload, videoUpload, UPLOAD_DIR, VIDEO_DIR, IMG_DIR, FILE_TYPES };
