const db = require("../config/database");
class Result {
  // constructor
  constructor(quizId, studentId, score) {
    this.quizId = quizId;
    this.studentId = studentId;
    this.score = score;
  }
  save(conn = db) {
    return conn.execute(
      `INSERT INTO results (quizId,studentId,score) VALUES (?,?,?) `,
      [this.quizId, this.studentId, this.score]
    );
  }

  static findById(id) {
    return db.execute("SELECT * FROM results  WHERE id = ?", [id]);
  }

  static deleteById(id) {
    return db.execute("DELETE FROM  results WHERE id = ?", [id]);
  }

  /** Results of a quiz with the student details, in one query. */
  static getPassedStudents(quizId) {
    return db.execute(
      `SELECT r.studentId, r.score, s.fullname AS fullName, s.email, c.groupeNumber
         FROM results r
         JOIN students s ON s.id = r.studentId
         LEFT JOIN cohorts c ON c.id = s.idCohorte
        WHERE r.quizId = ?
        ORDER BY r.score DESC, s.fullName`,
      [quizId]
    );
  }
}

module.exports = Result;
