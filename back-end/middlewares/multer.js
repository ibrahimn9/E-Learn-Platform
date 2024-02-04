const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const ApiError = require("../utils/ApiError");

const UPLOAD_DIR = path.join(__dirname, "..", "public", "uploads");
const MB = 1024 * 1024;

/** Allowed extensions per upload kind. */
const FILE_TYPES = {
	document: [
		".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".odt", ".odp",
		".txt", ".md", ".zip", ".rar", ".7z", ".png", ".jpg", ".jpeg",
	],
	csv: [".csv"],
};

const storage = multer.diskStorage({
	destination: (req, file, callback) => callback(null, UPLOAD_DIR),
	// Never trust the client file name: it may contain path separators.
	filename: (req, file, callback) => {
		const ext = path.extname(file.originalname).toLowerCase();
		callback(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
	},
});

/**
 * Creates a multer instance accepting a single kind of file.
 * @param {keyof FILE_TYPES} kind
 * @param {number} maxSizeMb
 */
const createUpload = (kind, maxSizeMb) =>
	multer({
		storage,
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

module.exports = { upload, csvUpload, UPLOAD_DIR, FILE_TYPES };
