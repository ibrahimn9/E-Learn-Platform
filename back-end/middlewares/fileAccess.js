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
const ApiError = require("../utils/ApiError");
const { protect } = require("./auth");
const { fileAccess } = require("../services/accessService");

const PUBLIC_DIR = path.join(__dirname, "..", "public");

const authorizeFile = asyncHandler(async (req, res, next) => {
	let url = `${req.baseUrl}${req.path}`;
	// Thumbnails are named after their video: /img/<video>.png
	if (req.baseUrl === "/img") {
		url = `/videos/${path.basename(req.path, ".png")}`;
	}
	const access = await fileAccess(req.user, req.role, decodeURIComponent(url));
	if (access === "missing") {
		return next(new ApiError("File not found", 404));
	}
	if (access === "forbidden") {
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

module.exports = { mountProtectedFiles };
