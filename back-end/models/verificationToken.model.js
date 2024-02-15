const db = require("../config/database");

/**
 * One-time tokens used for email verification (`verify`) and password
 * reset (`reset`). Only the SHA-256 hash of a token is stored.
 */
class VerificationToken {
	constructor(userId, tokenHash, role, purpose, expiresAt) {
		this.userId = userId;
		this.token = tokenHash;
		this.role = role;
		this.purpose = purpose;
		this.expiresAt = expiresAt;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO verification_tokens (user_id, token, role, purpose, expires_at) VALUES (?,?,?,?,?)`,
			[this.userId, this.token, this.role, this.purpose, this.expiresAt]
		);
	}
	static deleteById(id, conn = db) {
		return conn.execute(`DELETE FROM verification_tokens WHERE id = ?`, [id]);
	}
	static deleteAll(userId, role, purpose, conn = db) {
		return conn.execute(
			`DELETE FROM verification_tokens WHERE user_id = ? AND role = ? AND purpose = ?`,
			[userId, role, purpose]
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
	static findActiveForUser(userId, role, purpose) {
		return db.execute(
			`SELECT * FROM verification_tokens WHERE user_id = ? AND role = ? AND purpose = ? AND expires_at > NOW()`,
			[userId, role, purpose]
		);
	}
}

module.exports = VerificationToken;
