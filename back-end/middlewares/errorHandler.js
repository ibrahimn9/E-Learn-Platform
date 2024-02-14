const config = require("../config/index");
const { discardUpload } = require("../utils/files");
const logger = require("../utils/logger");

/**
 * Translates known low-level errors (JWT, MySQL, multer, body parser) into
 * an HTTP status and a message that is safe to show to clients.
 */
const normalizeError = (err) => {
	if (err.isOperational) {
		return { statusCode: err.statusCode, message: err.message };
	}
	if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
		return { statusCode: 401, message: "Invalid or expired session, please log in again" };
	}
	if (err.type === "entity.parse.failed") {
		return { statusCode: 400, message: "Malformed JSON body" };
	}
	if (err.type === "entity.too.large") {
		return { statusCode: 413, message: "Request body too large" };
	}
	if (err.name === "MulterError") {
		const statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
		return { statusCode, message: err.message };
	}
	switch (err.code) {
		case "ER_DUP_ENTRY":
			return { statusCode: 409, message: "This record already exists" };
		case "ER_SIGNAL_EXCEPTION":
			// raised by the cross-table email triggers (migration 007)
			if (err.sqlMessage === "email_in_use") {
				return { statusCode: 409, message: "An account with this email already exists" };
			}
			return { statusCode: 400, message: "The request breaks a data rule" };
		case "ER_NO_REFERENCED_ROW_2":
			return { statusCode: 400, message: "A referenced record does not exist" };
		case "ER_ROW_IS_REFERENCED_2":
			return { statusCode: 409, message: "This record is still referenced by other data" };
		default:
			return { statusCode: err.statusCode || 500, message: "Internal server error" };
	}
};

// eslint-disable-next-line no-unused-vars
const globalError = (err, req, res, next) => {
	// a failed request never keeps the files multer stored for it
	discardUpload(req.file);
	if (Array.isArray(req.files)) req.files.forEach(discardUpload);

	const { statusCode, message } = normalizeError(err);
	const status = `${statusCode}`.startsWith("4") ? "failed" : "error";

	if (statusCode >= 500) {
		(req.log || logger).error({ err }, "Unhandled error");
	}

	const body = { status, message };
	// lets a user quote the failing request when reporting a problem
	if (statusCode >= 500 && req.id) body.requestId = req.id;
	// Operational errors may carry structured details (e.g. a per-row report)
	if (err.isOperational && err.details) Object.assign(body, err.details);
	if (config.isDevelopment) {
		// Help debugging locally; never sent in production
		body.originalMessage = err.message;
		body.stack = err.stack;
	}
	res.status(statusCode).json(body);
};

module.exports = globalError;
