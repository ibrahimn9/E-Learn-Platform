const db = require("../config/database");
const bcrypt = require("bcrypt");
const { containsPattern } = require("../utils/sqlLike");

// Columns safe to expose (never the password hash).
const PUBLIC_COLUMNS = "id, fullName, email, isVerified, adminCreator, idCohorte";
class Student {
  // constructor
  constructor(fullName, email, password, adminCreator, idCohorte) {
    this.fullName = fullName;
    this.email = email;
    this.password = password;
    this.adminCreator = adminCreator;
    this.idCohorte = idCohorte;
  }
  async save(conn = db) {
    // Hash the password before saving
    this.password = await bcrypt.hash(this.password, 12);
    return await conn.execute(
      `INSERT INTO students (fullName , email , password , adminCreator, idCohorte) VALUES (?,?,?,?,?) `,
      [
        this.fullName,
        this.email,
        this.password,
        this.adminCreator,
        this.idCohorte,
      ]
    );
  }
  /** Insert with an already hashed password (bulk imports, inside a transaction). */
  static insertHashed({ fullName, email, passwordHash, adminCreator, idCohorte }, conn = db) {
    return conn.execute(
      "INSERT INTO students (fullName, email, password, adminCreator, idCohorte) VALUES (?,?,?,?,?)",
      [fullName, email, passwordHash, adminCreator, idCohorte]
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
      `SELECT ${PUBLIC_COLUMNS} FROM students WHERE id = ? AND adminCreator = ? `,
      [id, idAdmin]
    );
  }
  static findById(id) {
    return db.execute(
      "SELECT students.id, students.fullname, students.email, students.idCohorte, students.tokenVersion, cohorts.groupeNumber FROM students LEFT JOIN cohorts ON cohorts.id = students.idCohorte WHERE students.id = ?",
      [id]
    );
  }
  /** Student with the class of their current cohort (for updates). */
  static findWithClass(id) {
    return db.execute(
      `SELECT s.id, s.fullName, s.email, s.idCohorte, c.idClass, c.groupeNumber
         FROM students s LEFT JOIN cohorts c ON c.id = s.idCohorte
        WHERE s.id = ?`,
      [id]
    );
  }
  static updateUserVerified(isVerified, id, conn = db) {
    return conn.execute(
      `UPDATE students 
              SET isVerified = ?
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
  static findByNameOrEmail(name, email, adminCreator) {
    // partial, case-insensitive match on name and email
    name = containsPattern(name);
    email = containsPattern(email);

    return db.execute(
      `SELECT ${PUBLIC_COLUMNS} FROM students WHERE (fullName LIKE ? OR ? IS NULL) AND (email LIKE ? OR ? IS NULL) AND adminCreator = ?`,
      [name, name, email, email, adminCreator]
    );
  }
  static removeById(id) {
    return db.execute("DELETE FROM students WHERE id = ?", [id]);
  }
  static removeByClassId(classId) {
    return db.execute(
      "DELETE FROM students WHERE idCohorte IN (SELECT id FROM cohorts WHERE idClass = ?)",
      [classId]
    );
  }
  static async updateStudentDetails(fullName, email, idCohorte, id) {
    return db.execute(
      `UPDATE students 
		  SET fullName = ?,
			email = ?,
			idCohorte = ?
		  WHERE id = ?`,
      [fullName, email, idCohorte, id]
    );
  }
  /** Revokes every session issued to this user so far. */
  static incrementTokenVersion(id, conn = db) {
    return conn.execute(
      "UPDATE students SET tokenVersion = tokenVersion + 1 WHERE id = ?",
      [id]
    );
  }
}

module.exports = Student;
