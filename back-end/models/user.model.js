const { containsPattern } = require("../utils/sqlLike");
const { findPage } = require("../utils/listQuery");

/**
 * Search across student and teacher accounts (the admin's user directory).
 * Each row carries a `role`. Only the accounts the admin created are listed.
 */
class User {
  /** `sort` keys of GET /users. */
  static SORTABLE = {
    name: "fullName",
    email: "email",
    role: "role",
    createdAt: "created_at",
  };

  static SORT_SPEC = { sortable: User.SORTABLE, defaultSort: "name", tieBreaker: "role, id" };

  /**
   * @param {{ role?: "student"|"teacher", name?: string, email?: string, adminCreator: number }} filters
   * @param {object} options from listOptions()
   */
  static search({ role, name, email, adminCreator }, options) {
    const namePattern = containsPattern(name);
    const emailPattern = containsPattern(email);
    const where = `(fullName LIKE ? OR ? IS NULL) AND (email LIKE ? OR ? IS NULL) AND adminCreator = ?`;
    const whereParams = [namePattern, namePattern, emailPattern, emailPattern, adminCreator];
    const students = `SELECT id, fullName, email, isVerified, adminCreator, idCohorte, created_at,
                             'student' AS role
                        FROM students WHERE ${where}`;
    const teachers = `SELECT id, fullName, email, isVerified, adminCreator, NULL AS idCohorte, created_at,
                             'teacher' AS role
                        FROM teachers WHERE ${where}`;
    let sql;
    let params;
    if (role === "student") [sql, params] = [students, whereParams];
    else if (role === "teacher") [sql, params] = [teachers, whereParams];
    else [sql, params] = [`${students} UNION ALL ${teachers}`, [...whereParams, ...whereParams]];
    // wrapped so ORDER BY / COUNT apply to the whole union
    return findPage(`SELECT * FROM (${sql}) AS users`, params, options);
  }
}

module.exports = User;
