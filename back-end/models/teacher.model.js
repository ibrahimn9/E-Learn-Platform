const db = require("../config/database");
const bcrypt = require("bcrypt");

// Columns safe to expose (never the password hash).
const PUBLIC_COLUMNS = "id, full_name, email, is_verified, admin_creator";
class Teacher {
  // constructor
  constructor(fullName, email, password, adminCreator) {
    this.fullName = fullName;
    this.email = email;
    this.password = password;
    this.adminCreator = adminCreator;
  }
  async save(conn = db) {
    // Hash the password before saving
    this.password = await bcrypt.hash(this.password, 12);
    return await conn.execute(
      "INSERT INTO teachers (full_name , email , password  , admin_creator) VALUES (?,?,?,?)",
      [this.fullName, this.email, this.password, this.adminCreator]
    );
  }
  static fetchAll() {
    return db.execute(`SELECT ${PUBLIC_COLUMNS} FROM teachers`);
  }

  static searchByNameOrEmail(email) {
    return db.execute(
      `SELECT ${PUBLIC_COLUMNS} FROM teachers WHERE email = ? OR full_name = ?`,
      [email, email]
    );
  }
  /** Insert with an already hashed password (bulk imports, inside a transaction). */
  static insertHashed({ fullName, email, passwordHash, adminCreator }, conn = db) {
    return conn.execute(
      "INSERT INTO teachers (full_name, email, password, admin_creator) VALUES (?,?,?,?)",
      [fullName, email, passwordHash, adminCreator]
    );
  }
  static findByEmail(email) {
    return db.execute("SELECT * FROM teachers WHERE email = ?", [email]);
  }
  static findById(id) {
    return db.execute(`SELECT ${PUBLIC_COLUMNS}, token_version FROM teachers WHERE id = ?`, [id]);
  }
  static findByIdWithinAdmin(id, idAdmin) {
    return db.execute(
      `SELECT ${PUBLIC_COLUMNS} FROM teachers WHERE id = ? AND admin_creator = ? `,
      [id, idAdmin]
    );
  }
  static updateUserVerified(isVerified, id, conn = db) {
    return conn.execute(
      `UPDATE teachers 
              SET is_verified = ?
              WHERE id = ?`,
      [isVerified, id]
    );
  }
  static updatePassword(password, id, conn = db) {
    return conn.execute(
      `UPDATE teachers 
              SET password = ?
              WHERE id = ?`,
      [password, id]
    );
  }
  static removeById(id) {
    return db.execute("DELETE FROM teachers WHERE id = ?", [id]);
  }
  /** Modules of several teachers in one query, grouped by teacher id. */
  static async getModulesForTeachers(ids) {
    const byTeacher = new Map(ids.map((id) => [id, []]));
    if (!ids.length) return byTeacher;
    const [rows] = await db.query(
      `SELECT t.id AS teacher_id, t.full_name AS teacher_name, m.id AS module_id,
              m.name AS module_name, m.semester AS module_semester, (m.editor_id = t.id) AS is_editor
         FROM teachers t
         JOIN modules m ON m.editor_id = t.id
           OR EXISTS (SELECT 1 FROM module_teachers mta
                       WHERE mta.module_id = m.id AND mta.teacher_id = t.id)
        WHERE t.id IN (?)
        ORDER BY m.semester, m.name`,
      [ids]
    );
    for (const { teacherId, ...row } of rows) {
      byTeacher.get(teacherId).push({ ...row, isEditor: row.isEditor === 1 });
    }
    return byTeacher;
  }

  static getEditors() {
    return db.execute(`SELECT modules.id AS module_id, 
    teachers.id AS id, 
    teachers.full_name AS full_name
        FROM modules
        INNER JOIN teachers ON modules.editor_id = teachers.id;
    `);
  }
  /** Revokes every session issued to this user so far. */
  static incrementTokenVersion(id, conn = db) {
    return conn.execute(
      "UPDATE teachers SET token_version = token_version + 1 WHERE id = ?",
      [id]
    );
  }
}

module.exports = Teacher;
