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
      `INSERT INTO results (quiz_id,student_id,score) VALUES (?,?,?) `,
      [this.quizId, this.studentId, this.score]
    );
  }

  static findById(id) {
    return db.execute("SELECT * FROM results  WHERE id = ?", [id]);
  }

  /** A student's result for a quiz: [[row]] or [[]]. */
  static ofStudent(quizId, studentId) {
    return db.execute("SELECT score, created_at FROM results WHERE quiz_id = ? AND student_id = ?", [quizId, studentId]);
  }

  static deleteById(id) {
    return db.execute("DELETE FROM  results WHERE id = ?", [id]);
  }

  /** Results of a quiz with the student details, in one query. */
  static getPassedStudents(quizId) {
    return db.execute(
      `SELECT r.student_id, r.score, s.full_name AS full_name, s.email, c.group_number
         FROM results r
         JOIN users s ON s.id = r.student_id
         LEFT JOIN student_profiles sp ON sp.user_id = s.id
         LEFT JOIN cohorts c ON c.id = sp.cohort_id
        WHERE r.quiz_id = ?
        ORDER BY r.score DESC, s.full_name`,
      [quizId]
    );
  }
}

module.exports = Result;
