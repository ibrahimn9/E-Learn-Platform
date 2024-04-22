const db = require("../config/database");

/**
 * One-time tokens used for email verification (`verify`) and password
 * reset (`reset`). Only the SHA-256 hash of a token is stored.
 */
class VerificationToken {
	constructor(userId, tokenHash, purpose, expiresAt) {
		this.userId = userId;
		this.token = tokenHash;
		this.purpose = purpose;
		this.expiresAt = expiresAt;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO verification_tokens (user_id, token, purpose, expires_at) VALUES (?,?,?,?)`,
			[this.userId, this.token, this.purpose, this.expiresAt]
		);
	}
	/** Deletes one token: a link that was used. */
	static deleteById(id, conn = db) {
		return conn.execute(`DELETE FROM verification_tokens WHERE id = ?`, [id]);
	}
	/** Deletes a user's tokens of one purpose, so older links stop working. */
	static deleteAll(userId, purpose, conn = db) {
		return conn.execute(
			`DELETE FROM verification_tokens WHERE user_id = ? AND purpose = ?`,
			[userId, purpose]
		);
	}
	/** Returns the non-expired token row matching the hash and purpose. */
	static findValid(tokenHash, purpose) {
		return db.execute(
			`SELECT * FROM verification_tokens WHERE token = ? AND purpose = ? AND expires_at > NOW()`,
			[tokenHash, purpose]
		);
	}
	/** Returns the non-expired tokens of a user for a purpose. */
	static findActiveForUser(userId, purpose) {
		return db.execute(
			`SELECT * FROM verification_tokens WHERE user_id = ? AND purpose = ? AND expires_at > NOW()`,
			[userId, purpose]
		);
	}
}

module.exports = VerificationToken;
