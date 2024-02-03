const crypto = require("crypto");

/** Lifetime of one-time tokens, in minutes. */
const TOKEN_TTL_MINUTES = {
	verify: 24 * 60,
	reset: 30,
};

/** SHA-256 hash of a token, as stored in the database. */
const hashToken = (token) =>
	crypto.createHash("sha256").update(String(token)).digest("hex");

/**
 * Generates a random one-time token.
 * @returns {{ token: string, hash: string, expiresAt: Date }}
 *   `token` is sent to the user, only `hash` is persisted.
 */
const generateToken = (purpose) => {
	const token = crypto.randomBytes(32).toString("hex");
	const ttl = TOKEN_TTL_MINUTES[purpose];
	return {
		token,
		hash: hashToken(token),
		expiresAt: new Date(Date.now() + ttl * 60 * 1000),
	};
};

module.exports = { generateToken, hashToken, TOKEN_TTL_MINUTES };
