const db = require("../config/database");
const User = require("./user.model");

/** Teacher accounts: users with the "teacher" role. */
class Teacher {
  /**
   * @param {import("./user.model").NewAccount} account
   * @param {object} [conn]
   * @returns {Promise<number>} the new user id
   */
  static create({ fullName, email, password, passwordHash, createdBy }, conn) {
    return User.create({ fullName, email, password, passwordHash, createdBy, role: "teacher" }, conn);
  }

  /** Exact match on the email or the full name (module editor filter). */
  static searchByNameOrEmail(value) {
    return db.execute(
      `SELECT id, full_name, email, is_verified, created_by
         FROM users
        WHERE role = 'teacher' AND (email = ? OR full_name = ?)`,
      [value, value]
    );
  }

  /** One teacher account, without its password. */
  static findById(id) {
    return db.execute(
      "SELECT id, full_name, email, is_verified, created_by FROM users WHERE id = ? AND role = 'teacher'",
      [id]
    );
  }

  /** The ids, among `ids`, that belong to teacher accounts. */
  static async existingIds(ids) {
    if (!ids.length) return new Set();
    const [rows] = await db.query("SELECT id FROM users WHERE id IN (?) AND role = 'teacher'", [ids]);
    return new Set(rows.map((row) => row.id));
  }

  /** Deletes a teacher account; what they created stays, without its author. */
  static removeById(id) {
    return User.removeById(id, "teacher");
  }

  /** Modules of several teachers in one query, grouped by teacher id. */
  static async getModulesForTeachers(ids) {
    const byTeacher = new Map(ids.map((id) => [id, []]));
    if (!ids.length) return byTeacher;
    const [rows] = await db.query(
      `SELECT t.id AS teacher_id, t.full_name AS teacher_name, m.id AS module_id,
              m.name AS module_name, m.semester AS module_semester, (m.editor_id = t.id) AS is_editor
         FROM users t
         JOIN modules m ON m.editor_id = t.id
           OR EXISTS (SELECT 1 FROM module_teachers mta
                       WHERE mta.module_id = m.id AND mta.teacher_id = t.id)
        WHERE t.id IN (?) AND t.role = 'teacher'
        ORDER BY m.semester, m.name`,
      [ids]
    );
    for (const { teacherId, ...row } of rows) {
      byTeacher.get(teacherId).push({ ...row, isEditor: row.isEditor === 1 });
    }
    return byTeacher;
  }

  /** The editor of each module. */
  static getEditors() {
    return db.execute(
      `SELECT m.id AS module_id, t.id, t.full_name
         FROM modules m
         JOIN users t ON t.id = m.editor_id`
    );
  }
}

module.exports = Teacher;
