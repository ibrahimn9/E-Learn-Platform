/**
 * CSRF protection for cookie-authenticated, state-changing requests.
 *
 * 1. If the browser sends an Origin header it must be an allowed origin.
 * 2. Requests must carry the custom header `X-Requested-With`. Browsers
 *    cannot add custom headers to cross-site requests without a CORS
 *    preflight, which only our front-end origin passes.
 * Combined with SameSite=Lax cookies this blocks cross-site form posts.
 */
const config = require("../config/index");
const ApiError = require("../utils/ApiError");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Rejects a state-changing request from an origin not allowed, or without X-Requested-With, with a
 * 403.
 */
const csrfProtection = (req, res, next) => {
	if (SAFE_METHODS.has(req.method)) return next();

	const origin = req.get("Origin");
	if (origin && !config.corsOrigins.includes(origin)) {
		return next(new ApiError("Cross-site request blocked", 403));
	}
	if (!req.get("X-Requested-With")) {
		return next(new ApiError("Missing X-Requested-With header", 403));
	}
	next();
};

module.exports = csrfProtection;
