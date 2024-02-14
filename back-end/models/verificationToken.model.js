const db = require("../config/database");

/**
 * One-time tokens used for email verification (`verify`) and password
 * reset (`reset`). Only the SHA-256 hash of a token is stored.
 */
class VerificationToken {
	constructor(idUser, tokenHash, role, purpose, expiresAt) {
		this.idUser = idUser;
		this.token = tokenHash;
		this.role = role;
		this.purpose = purpose;
		this.expiresAt = expiresAt;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO verificationToken (idUser, token, role, purpose, expires_at) VALUES (?,?,?,?,?)`,
			[this.idUser, this.token, this.role, this.purpose, this.expiresAt]
		);
	}
	static deleteById(id, conn = db) {
		return conn.execute(`DELETE FROM verificationToken WHERE id = ?`, [id]);
	}
	static deleteAll(idUser, role, purpose, conn = db) {
		return conn.execute(
			`DELETE FROM verificationToken WHERE idUser = ? AND role = ? AND purpose = ?`,
			[idUser, role, purpose]
		);
	}
	/** Returns the non-expired token row matching the hash and purpose. */
	static findValid(tokenHash, purpose) {
		return db.execute(
			`SELECT * FROM verificationToken WHERE token = ? AND purpose = ? AND expires_at > NOW()`,
			[tokenHash, purpose]
		);
	}
	/** Returns the non-expired tokens of a user for a purpose. */
	static findActiveForUser(userId, role, purpose) {
		return db.execute(
			`SELECT * FROM verificationToken WHERE idUser = ? AND role = ? AND purpose = ? AND expires_at > NOW()`,
			[userId, role, purpose]
		);
	}
}

module.exports = VerificationToken;
