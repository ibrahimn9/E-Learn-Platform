const db = require("../config/database");
const bcrypt = require("bcrypt");

// Columns safe to expose (never the password hash).
const PUBLIC_COLUMNS = "id, full_name, email, is_verified, admin_creator, cohort_id";
class Student {
  // constructor
  constructor(fullName, email, password, adminCreator, cohortId) {
    this.fullName = fullName;
    this.email = email;
    this.password = password;
    this.adminCreator = adminCreator;
    this.cohortId = cohortId;
  }
  async save(conn = db) {
    // Hash the password before saving
    this.password = await bcrypt.hash(this.password, 12);
    return await conn.execute(
      `INSERT INTO students (full_name , email , password , admin_creator, cohort_id) VALUES (?,?,?,?,?) `,
      [
        this.fullName,
        this.email,
        this.password,
        this.adminCreator,
        this.cohortId,
      ]
    );
  }
  /** Insert with an already hashed password (bulk imports, inside a transaction). */
  static insertHashed({ fullName, email, passwordHash, adminCreator, cohortId }, conn = db) {
    return conn.execute(
      "INSERT INTO students (full_name, email, password, admin_creator, cohort_id) VALUES (?,?,?,?,?)",
      [fullName, email, passwordHash, adminCreator, cohortId]
    );
  }
  static fetchAll() {
    return db.execute(`SELECT ${PUBLIC_COLUMNS} FROM students`);
  }

  static findByEmail(email) {
    return db.execute("SELECT * FROM `students` WHERE `email` = ?", [email]);
  }
  static findByIdWithinAdmin(id, idAdmin) {
    return db.execute(
      `SELECT ${PUBLIC_COLUMNS} FROM students WHERE id = ? AND admin_creator = ? `,
      [id, idAdmin]
    );
  }
  static findById(id) {
    return db.execute(
      "SELECT students.id, students.full_name, students.email, students.cohort_id, students.token_version, cohorts.group_number FROM students LEFT JOIN cohorts ON cohorts.id = students.cohort_id WHERE students.id = ?",
      [id]
    );
  }
  /** Student with the class of their current cohort (for updates). */
  static findWithClass(id) {
    return db.execute(
      `SELECT s.id, s.full_name, s.email, s.cohort_id, c.class_id, c.group_number
         FROM students s LEFT JOIN cohorts c ON c.id = s.cohort_id
        WHERE s.id = ?`,
      [id]
    );
  }
  static updateUserVerified(isVerified, id, conn = db) {
    return conn.execute(
      `UPDATE students 
              SET is_verified = ?
              WHERE id = ?`,
      [isVerified, id]
    );
  }
  static updatePassword(password, id, conn = db) {
    return conn.execute(
      `UPDATE students 
              SET password = ?
              WHERE id = ?`,
      [password, id]
    );
  }
  static removeById(id) {
    return db.execute("DELETE FROM students WHERE id = ?", [id]);
  }
  static removeByClassId(classId) {
    return db.execute(
      "DELETE FROM students WHERE cohort_id IN (SELECT id FROM cohorts WHERE class_id = ?)",
      [classId]
    );
  }
  static async updateStudentDetails(fullName, email, cohortId, id) {
    return db.execute(
      `UPDATE students 
		  SET full_name = ?,
			email = ?,
			cohort_id = ?
		  WHERE id = ?`,
      [fullName, email, cohortId, id]
    );
  }
  /** Revokes every session issued to this user so far. */
  static incrementTokenVersion(id, conn = db) {
    return conn.execute(
      "UPDATE students SET token_version = token_version + 1 WHERE id = ?",
      [id]
    );
  }
}

module.exports = Student;
