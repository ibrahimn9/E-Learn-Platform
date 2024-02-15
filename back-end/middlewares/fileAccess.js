/**
 * Authenticated access to uploaded files (/uploads, /videos, /img).
 *
 * Files used to be served publicly by express.static. Each request is now
 * matched to the record that references the file, and the current user
 * must be allowed to access the module it belongs to. Student submissions
 * are only visible to their author and to the module's teachers.
 */
const path = require("path");
const express = require("express");
const asyncHandler = require("express-async-handler");
const db = require("../config/database");
const ApiError = require("../utils/ApiError");
const { protect } = require("../controllers/authController");
const { canAccessModule } = require("./access");

const PUBLIC_DIR = path.join(__dirname, "..", "public");

/** Finds the module (and owner, for submissions) referencing a file URL. */
const findFileOwner = async (url) => {
	const lookups = [
		[
			`SELECT c.module_id AS module_id FROM documents d
			 JOIN chapters c ON c.id = d.chapter_id WHERE d.file = ? LIMIT 1`,
			[url],
		],
		["SELECT module_id AS module_id FROM moocs WHERE link = ? LIMIT 1", [url]],
		["SELECT module_id FROM assignments WHERE uploaded_link = ? LIMIT 1", [url]],
		[
			`SELECT a.module_id, s.student_id AS ownerId FROM submissions s
			 JOIN assignments a ON a.id = s.assignment_id WHERE s.submit_link = ? LIMIT 1`,
			[url],
		],
	];
	for (const [sql, params] of lookups) {
		const [[row]] = await db.execute(sql, params);
		if (row) return row;
	}
	return undefined;
};

const authorizeFile = asyncHandler(async (req, res, next) => {
	let url = `${req.baseUrl}${req.path}`;
	// Thumbnails are named after their video: /img/<video>.png
	if (req.baseUrl === "/img") {
		url = `/videos/${path.basename(req.path, ".png")}`;
	}
	const owner = await findFileOwner(decodeURIComponent(url));
	if (!owner) {
		return next(new ApiError("File not found", 404));
	}
	if (owner.ownerId && req.role === "student" && owner.ownerId !== req.user.id) {
		return next(new ApiError("You do not have access to this file", 403));
	}
	if (!(await canAccessModule(req.user, req.role, owner.moduleId))) {
		return next(new ApiError("You do not have access to this file", 403));
	}
	// Never let an uploaded file run scripts in the API origin
	res.setHeader("Content-Security-Policy", "default-src 'none'; media-src 'self'; sandbox");
	res.setHeader("X-Content-Type-Options", "nosniff");
	next();
});

/** Mounts the protected static folders on the app. */
const mountProtectedFiles = (app) => {
	["uploads", "videos", "img"].forEach((folder) => {
		app.use(
			`/${folder}`,
			protect,
			authorizeFile,
			express.static(path.join(PUBLIC_DIR, folder), { index: false, dotfiles: "deny" })
		);
	});
};

module.exports = { mountProtectedFiles, findFileOwner };
