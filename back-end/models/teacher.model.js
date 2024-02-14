const db = require("../config/database");
const bcrypt = require("bcrypt");
const { containsPattern } = require("../utils/sqlLike");

// Columns safe to expose (never the password hash).
const PUBLIC_COLUMNS = "id, fullName, email, isVerified, adminCreator";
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
      "INSERT INTO teachers (fullName , email , password  , adminCreator) VALUES (?,?,?,?)",
      [this.fullName, this.email, this.password, this.adminCreator]
    );
  }
  static fetchAll() {
    return db.execute(`SELECT ${PUBLIC_COLUMNS} FROM teachers`);
  }

  static searchByNameOrEmail(email) {
    return db.execute(
      `SELECT ${PUBLIC_COLUMNS} FROM teachers WHERE email = ? OR fullName = ?`,
      [email, email]
    );
  }
  /** Insert with an already hashed password (bulk imports, inside a transaction). */
  static insertHashed({ fullName, email, passwordHash, adminCreator }, conn = db) {
    return conn.execute(
      "INSERT INTO teachers (fullName, email, password, adminCreator) VALUES (?,?,?,?)",
      [fullName, email, passwordHash, adminCreator]
    );
  }
  static findByEmail(email) {
    return db.execute("SELECT * FROM teachers WHERE email = ?", [email]);
  }
  static findById(id) {
    return db.execute(`SELECT ${PUBLIC_COLUMNS}, tokenVersion FROM teachers WHERE id = ?`, [id]);
  }
  static findByIdWithinAdmin(id, idAdmin) {
    return db.execute(
      `SELECT ${PUBLIC_COLUMNS} FROM teachers WHERE id = ? AND adminCreator = ? `,
      [id, idAdmin]
    );
  }
  static updateUserVerified(isVerified, id, conn = db) {
    return conn.execute(
      `UPDATE teachers 
              SET isVerified = ?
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
  static findByNameOrEmail(name, email, adminCreator) {
    // partial, case-insensitive match on name and email
    name = containsPattern(name);
    email = containsPattern(email);

    return db.execute(
      `SELECT ${PUBLIC_COLUMNS} FROM teachers WHERE (fullName LIKE ? OR ? IS NULL) AND (email LIKE ? OR ? IS NULL) AND adminCreator = ?`,
      [name, name, email, email, adminCreator]
    );
  }
  static removeById(id) {
    return db.execute("DELETE FROM teachers WHERE id = ?", [id]);
  }
  /**
   * Every module the teacher works on: as a member (module_teacher_association)
   * or as its editor (modules.idEditor), the same rule used for access checks.
   */
  static async getTeacherWithModules(id) {
    const [rows] = await db.execute(
      `SELECT t.fullName AS teacher_name, m.id AS module_id, m.name AS module_name,
              m.semester AS module_semester, (m.idEditor = t.id) AS is_editor
         FROM teachers t
         JOIN modules m ON m.idEditor = t.id
           OR EXISTS (SELECT 1 FROM module_teacher_association mta
                       WHERE mta.idModule = m.id AND mta.idTeacher = t.id)
        WHERE t.id = ?
        ORDER BY m.semester, m.name`,
      [id]
    );
    return rows.map((row) => ({ ...row, is_editor: row.is_editor === 1 }));
  }

  /** Modules of several teachers in one query, grouped by teacher id. */
  static async getModulesForTeachers(ids) {
    const byTeacher = new Map(ids.map((id) => [id, []]));
    if (!ids.length) return byTeacher;
    const [rows] = await db.query(
      `SELECT t.id AS teacher_id, t.fullName AS teacher_name, m.id AS module_id,
              m.name AS module_name, m.semester AS module_semester, (m.idEditor = t.id) AS is_editor
         FROM teachers t
         JOIN modules m ON m.idEditor = t.id
           OR EXISTS (SELECT 1 FROM module_teacher_association mta
                       WHERE mta.idModule = m.id AND mta.idTeacher = t.id)
        WHERE t.id IN (?)
        ORDER BY m.semester, m.name`,
      [ids]
    );
    for (const { teacher_id: teacherId, ...row } of rows) {
      byTeacher.get(teacherId).push({ ...row, is_editor: row.is_editor === 1 });
    }
    return byTeacher;
  }

  static getEditors() {
    return db.execute(`SELECT modules.id AS moduleId, 
    teachers.id AS id, 
    teachers.fullName AS fullName
        FROM modules
        INNER JOIN teachers ON modules.idEditor = teachers.id;
    `);
  }
  /** Revokes every session issued to this user so far. */
  static incrementTokenVersion(id, conn = db) {
    return conn.execute(
      "UPDATE teachers SET tokenVersion = tokenVersion + 1 WHERE id = ?",
      [id]
    );
  }
}

module.exports = Teacher;
