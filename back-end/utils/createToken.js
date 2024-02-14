const jwt = require("jsonwebtoken");
const config = require("../config/index");

/**
 * Signs a session token.
 * @param {[number, string, number?]} payload [userId, role, tokenVersion]
 */
const createToken = ([userId, role, tokenVersion = 0]) =>
	jwt.sign({ userId, role, tv: tokenVersion }, config.jwt.secret, {
		expiresIn: config.jwt.expiresIn,
	});

module.exports = createToken;
