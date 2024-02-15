const jwt = require("jsonwebtoken");
const config = require("../config/index");

const COOKIE_NAME = "access_token";

const baseOptions = () => ({
	httpOnly: true, // not readable from JavaScript (XSS cannot steal it)
	secure: config.isProduction, // HTTPS only in production
	sameSite: "lax",
	path: "/",
});

/** Stores the session JWT in an httpOnly cookie that expires with it. */
const setAuthCookie = (res, token) => {
	const { exp } = /** @type {import("jsonwebtoken").JwtPayload} */ (jwt.decode(token));
	res.cookie(COOKIE_NAME, token, {
		...baseOptions(),
		maxAge: Math.max(0, exp * 1000 - Date.now()),
	});
	return res;
};

const clearAuthCookie = (res) => {
	res.clearCookie(COOKIE_NAME, baseOptions());
	return res;
};

module.exports = { COOKIE_NAME, setAuthCookie, clearAuthCookie };
