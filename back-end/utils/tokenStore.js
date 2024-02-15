const VerificationToken = require("../models/verificationToken.model");
const withTransaction = require("./transaction");
const ApiError = require("./ApiError");

/**
 * Replace a user's tokens of one purpose with a new one, atomically:
 * there is never a moment with zero or two valid tokens.
 * Pass `conn` to join a transaction that is already open.
 */
const replaceToken = (userId, role, purpose, hash, expiresAt, conn) => {
	const work = async (c) => {
		await VerificationToken.deleteAll(userId, role, purpose, c);
		await new VerificationToken(userId, hash, role, purpose, expiresAt).save(c);
	};
	return conn ? work(conn) : withTransaction(work);
};

/**
 * Delete a token inside the caller's transaction. Throws if another request
 * already used it, so a link can only be consumed once.
 */
const consumeToken = async (id, conn) => {
	const [result] = await VerificationToken.deleteById(id, conn);
	if (result.affectedRows !== 1) {
		throw new ApiError("This link is invalid or has expired", 400);
	}
};

module.exports = { replaceToken, consumeToken };
