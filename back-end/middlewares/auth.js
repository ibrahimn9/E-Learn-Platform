const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const { COOKIE_NAME } = require("../utils/authCookie");
const { authenticate } = require("../services/authService");

/** Loads the account of the session cookie into req.user and req.role. */
const protect = asyncHandler(async (req, res, next) => {
	const { user, role } = await authenticate(req.cookies[COOKIE_NAME]);
	req.user = user;
	req.role = role;
	next();
});

/** Only lets the given roles through (use after protect). */
const allowedTo =
	(...roles) =>
	(req, res, next) => {
		if (!roles.includes(req.role)) {
			return next(new ApiError("You are not allowed to access this route", 403));
		}
		next();
	};

module.exports = { protect, allowedTo };
