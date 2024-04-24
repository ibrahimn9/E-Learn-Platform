const { rateLimit } = require("express-rate-limit");
const config = require("../config/index");

/** Answers a request over the limit with the API's JSON error body. */
const handler = (req, res, next, options) =>
	res.status(options.statusCode).json({
		status: "failed",
		message: "Too many attempts, please try again later",
	});

/** A limiter allowing `max` requests per IP in a window of `windowMinutes`; off in tests. */
const create = (max, windowMinutes) =>
	rateLimit({
		windowMs: windowMinutes * 60 * 1000,
		limit: max,
		standardHeaders: "draft-7",
		legacyHeaders: false,
		skip: () => config.isTest,
		handler,
	});

/** Brute-force protection for the login form. */
const loginLimiter = create(10, 15);
/** Limits endpoints that send emails or consume one-time tokens. */
const emailLimiter = create(5, 15);

module.exports = { loginLimiter, emailLimiter };
