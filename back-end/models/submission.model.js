const db = require("../config/database");
class Submission {
  // constructor
  constructor(assignmentId, studentId, taken, submitLink) {
    this.assignmentId = assignmentId;
    this.studentId = studentId;
    this.taken = taken;
    this.submitLink = submitLink;
  }
  save(conn = db) {
    return conn.execute(
      `INSERT INTO submissions (assignment_id,student_id,taken,submit_link) VALUES (?,?,?,?) `,
      [this.assignmentId, this.studentId, this.taken, this.submitLink]
    );
  }

  /** The submissions of one student, with the teacher's evaluation if any. */
  static findByStudentId(studentId) {
    return db.execute(
      `SELECT sub.id, sub.student_id, sub.assignment_id, sub.taken, sub.submit_link,
              r.status, r.grade, r.feedback, a.max_grade
         FROM submissions sub
         JOIN assignments a ON a.id = sub.assignment_id
         LEFT JOIN assignment_results r
           ON r.assignment_id = sub.assignment_id AND r.student_id = sub.student_id
        WHERE sub.student_id = ?`,
      [studentId]
    );
  }
  /** Every submission of an assignment, with the student and evaluation. */
  static findByAssignmentId(assignmentId) {
    return db.execute(
      `SELECT sub.id, sub.student_id, sub.assignment_id, sub.taken, sub.submit_link,
              s.full_name, s.email, c.group_number, r.status, r.grade, r.feedback
         FROM submissions sub
         JOIN users s ON s.id = sub.student_id
         LEFT JOIN student_profiles sp ON sp.user_id = s.id
         LEFT JOIN cohorts c ON c.id = sp.cohort_id
         LEFT JOIN assignment_results r
           ON r.assignment_id = sub.assignment_id AND r.student_id = sub.student_id
        WHERE sub.assignment_id = ?
        ORDER BY s.full_name`,
      [assignmentId]
    );
  }
  /** Replace the file of an existing submission. */
  static replaceLink(id, submitLink, conn = db) {
    return conn.execute("UPDATE submissions SET submit_link = ?, taken = 1 WHERE id = ?", [
      submitLink,
      id,
    ]);
  }
  /** The assignment's deadline state and whether this student was evaluated. */
  static submissionWindow(assignmentId, studentId) {
    return db.execute(
      `SELECT a.id, a.time_end,
              (a.time_end IS NOT NULL AND NOW() > a.time_end) AS closed,
              EXISTS (SELECT 1 FROM assignment_results r
                       WHERE r.assignment_id = a.id AND r.student_id = ?) AS evaluated
         FROM assignments a
        WHERE a.id = ?`,
      [studentId, assignmentId]
    );
  }
  /** A student's submission for an assignment: one row, or none. Takes the assignment first. */
  static findByStudentIdAndAssignmentId(assignmentId, studentId) {
    return db.execute(
      "SELECT * FROM submissions AS s WHERE s.student_id = ? AND s.assignment_id = ?",
      [studentId, assignmentId]
    );
  }
}

module.exports = Submission;
