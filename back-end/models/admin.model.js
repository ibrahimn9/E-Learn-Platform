const db = require("../config/database");
const bcrypt = require("bcrypt");

// Columns safe to expose (never the password hash).
const PUBLIC_COLUMNS = "id, full_name, email, is_verified";
class Admin {
	// constructor
	constructor(fullName, email, password) {
		this.fullName = fullName;
		this.email = email;
		this.password = password;
	}
	async save(conn = db) {
		// Hash the password before saving
		this.password = await bcrypt.hash(this.password, 12);
		return conn.execute(
			`INSERT INTO admins (full_name , email , password ) VALUES (?,?,?) `,
			[this.fullName, this.email, this.password]
		);
	}
	static fetchAll() {
		return db.execute(`SELECT ${PUBLIC_COLUMNS} FROM admins`);
	}

	static findByEmail(email) {
		return db.execute("SELECT * FROM `admins` WHERE `email` = ?", [email]);
	}
	static findById(id) {
		return db.execute(`SELECT ${PUBLIC_COLUMNS}, token_version FROM admins WHERE id = ?`, [id]);
	}
	static updateUserVerified(isVerified, id, conn = db) {
		return conn.execute(
			`UPDATE admins 
              SET is_verified = ?
              WHERE id = ?`,
			[isVerified, id]
		);
	}
	static updatePassword(password, id, conn = db) {
		return conn.execute(
			`UPDATE admins 
              SET password = ?
              WHERE id = ?`,
			[password, id]
		);
	}
  /** Revokes every session issued to this user so far. */
  static incrementTokenVersion(id, conn = db) {
    return conn.execute(
      "UPDATE admins SET token_version = token_version + 1 WHERE id = ?",
      [id]
    );
  }
}

module.exports = Admin;
