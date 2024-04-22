const bcrypt = require("bcrypt");
const db = require("../config/database");
const withTransaction = require("../utils/transaction");
const { containsPattern } = require("../utils/sqlLike");
const { findPage } = require("../utils/listQuery");

const ROLES = ["admin", "teacher", "student"];

/** @typedef {"admin" | "teacher" | "student"} Role */

/**
 * The account of a session, as sent to the client.
 * @typedef {object} SessionUser
 * @property {number} id
 * @property {string} fullName
 * @property {string} email
 * @property {string|null} avatar   URL of the profile picture (/avatars/...)
 * @property {number} emailNotifications  1 when notifications are also emailed
 * @property {Role} role
 * @property {number} isVerified
 * @property {number} [cohortId]     students only
 * @property {number} [groupNumber]  students only
 */

/**
 * @typedef {object} NewAccount
 * @property {string} fullName
 * @property {string} email
 * @property {string} [password]      plain text, hashed on insert
 * @property {string} [passwordHash]  already hashed
 * @property {number | null} [createdBy]  the admin who created it
 * @property {number | null} [cohortId]   students only
 */
const BCRYPT_ROUNDS = 12;

/**
 * Every account (admin, teacher, student) is a row of `users`. What only
 * students have lives in `student_profiles`.
 */
class User {
  static ROLES = ROLES;

  /** `sort` keys of GET /users. */
  static SORTABLE = {
    name: "u.full_name",
    email: "u.email",
    role: "u.role",
    createdAt: "u.created_at",
  };

  static SORT_SPEC = { sortable: User.SORTABLE, defaultSort: "name", tieBreaker: "u.role, u.id" };

  /** Full row for sign-in, password hash included. */
  static findByEmail(email) {
    return db.execute("SELECT * FROM users WHERE email = ?", [email]);
  }

  /**
   * Session view of an account: public fields plus the token version, and
   * the cohort and group of a student.
   * @returns {Promise<(SessionUser & { tokenVersion: number }) | undefined>}
   */
  static async findById(id) {
    const [[row]] = await db.execute(
      `SELECT u.id, u.full_name, u.email, u.avatar, u.email_notifications, u.role, u.is_verified, u.token_version,
              sp.cohort_id, c.group_number
         FROM users u
         LEFT JOIN student_profiles sp ON sp.user_id = u.id
         LEFT JOIN cohorts c ON c.id = sp.cohort_id
        WHERE u.id = ?`,
      [id]
    );
    if (!row) return undefined;
    if (row.role !== "student") {
      delete row.cohortId;
      delete row.groupNumber;
    }
    return row;
  }

  /**
   * Creates an account. `password` is hashed here; pass `passwordHash`
   * instead when it already is (bulk imports hash before the transaction).
   * A student also gets a profile row, in the same transaction.
   * @param {NewAccount & { role: Role }} account
   * @param {object} [conn] connection of an open transaction
   * @returns {Promise<number>} the new user id
   */
  static async create(
    { fullName, email, password, passwordHash, role, createdBy = null, cohortId = null },
    conn
  ) {
    if (!ROLES.includes(role)) throw new Error(`Unknown role: ${role}`);
    const hash = passwordHash || (await bcrypt.hash(password, BCRYPT_ROUNDS));
    const work = async (c) => {
      const [result] = await c.execute(
        "INSERT INTO users (full_name, email, password, role, created_by) VALUES (?,?,?,?,?)",
        [fullName, email, hash, role, createdBy]
      );
      if (role === "student") {
        await c.execute("INSERT INTO student_profiles (user_id, cohort_id) VALUES (?,?)", [
          result.insertId,
          cohortId,
        ]);
      }
      return result.insertId;
    };
    return conn ? work(conn) : withTransaction(work);
  }

  /** A student or teacher account created by the given admin. */
  static async findCreatedBy(id, createdBy) {
    const [[row]] = await db.execute(
      `SELECT u.id, u.full_name, u.email, u.role, u.is_verified, u.created_by, u.created_at,
              sp.cohort_id
         FROM users u
         LEFT JOIN student_profiles sp ON sp.user_id = u.id
        WHERE u.id = ? AND u.created_by = ?`,
      [id, createdBy]
    );
    if (row && row.role !== "student") delete row.cohortId;
    return row;
  }

  /** Emails, among `emails`, that already belong to an account (lower-cased). */
  static async existingEmails(emails) {
    if (!emails.length) return new Set();
    const [rows] = await db.query("SELECT email FROM users WHERE email IN (?)", [emails]);
    return new Set(rows.map((row) => row.email.toLowerCase()));
  }

  /** Whether an account, of any role, already uses this email address. */
  static async emailTaken(email) {
    const [rows] = await db.execute("SELECT 1 FROM users WHERE email = ? LIMIT 1", [email]);
    return rows.length > 0;
  }

  /** Marks the email address of an account as confirmed, or not. */
  static setVerified(id, isVerified, conn = db) {
    return conn.execute("UPDATE users SET is_verified = ? WHERE id = ?", [isVerified, id]);
  }

  /** Only the account's own fields: a user edits their name, nothing else. */
  static setFullName(id, fullName) {
    return db.execute("UPDATE users SET full_name = ? WHERE id = ?", [fullName, id]);
  }

  /** Whether the account also gets its notifications by email. */
  static setEmailNotifications(id, enabled) {
    return db.execute("UPDATE users SET email_notifications = ? WHERE id = ?", [enabled ? 1 : 0, id]);
  }

  /** Stores the path of the profile picture, or null to use the initials. */
  static setAvatar(id, avatar) {
    return db.execute("UPDATE users SET avatar = ? WHERE id = ?", [avatar, id]);
  }

  /** The bcrypt hash of an account's password, to check the current one. */
  static findPasswordHash(id) {
    return db.execute("SELECT password FROM users WHERE id = ?", [id]);
  }

  /** Stores a new bcrypt hash; the caller ends the other sessions. */
  static setPasswordHash(id, passwordHash, conn = db) {
    return conn.execute("UPDATE users SET password = ? WHERE id = ?", [passwordHash, id]);
  }

  /** Revokes every session issued to this user so far. */
  static incrementTokenVersion(id, conn = db) {
    return conn.execute("UPDATE users SET token_version = token_version + 1 WHERE id = ?", [id]);
  }

  /** Deletes an account, only when it has the expected role. */
  static removeById(id, role) {
    return db.execute("DELETE FROM users WHERE id = ? AND role = ?", [id, role]);
  }

  /**
   * The admin's user directory: students and teachers they created.
   * @param {{ role?: "student"|"teacher", name?: string, email?: string, createdBy: number }} filters
   * @param {object} options from listOptions()
   */
  static search({ role, name, email, createdBy }, options) {
    const namePattern = containsPattern(name);
    const emailPattern = containsPattern(email);
    const roles = role ? [role] : ["student", "teacher"];
    return findPage(
      `SELECT u.id, u.full_name, u.email, u.is_verified, u.created_by, sp.cohort_id,
              u.created_at, u.role
         FROM users u
         LEFT JOIN student_profiles sp ON sp.user_id = u.id
        WHERE u.role IN (?) AND u.created_by = ?
          AND (u.full_name LIKE ? OR ? IS NULL)
          AND (u.email LIKE ? OR ? IS NULL)`,
      [roles, createdBy, namePattern, namePattern, emailPattern, emailPattern],
      options
    );
  }
}

module.exports = User;
