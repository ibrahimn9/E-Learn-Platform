const jwt = require("jsonwebtoken");
const config = require("../config");

const createToken = (payload) =>
	jwt.sign(
		{ userId: payload[0], role: payload[1] },
		config.jwt.secret,
		{
			expiresIn: config.jwt.expiresIn,
		}
	);

module.exports = createToken;
