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
      `INSERT INTO submission (assignmentId,studentId,taken,submitLink) VALUES (?,?,?,?) `,
      [this.assignmentId, this.studentId, this.taken, this.submitLink]
    );
  }

  /** The submissions of one student, with the teacher's evaluation if any. */
  static findByStudentId(studentId) {
    return db.execute(
      `SELECT sub.id, sub.studentId, sub.assignmentId, sub.taken, sub.submitLink, r.status
         FROM submission sub
         LEFT JOIN assignmentResult r
           ON r.assignmentId = sub.assignmentId AND r.studentId = sub.studentId
        WHERE sub.studentId = ?`,
      [studentId]
    );
  }
  /** Every submission of an assignment, with the student and evaluation. */
  static findByAssignmentId(assignmentId) {
    return db.execute(
      `SELECT sub.id, sub.studentId, sub.assignmentId, sub.taken, sub.submitLink,
              s.fullName AS fullname, s.email, c.groupeNumber, r.status
         FROM submission sub
         JOIN students s ON s.id = sub.studentId
         LEFT JOIN cohorts c ON c.id = s.idCohorte
         LEFT JOIN assignmentResult r
           ON r.assignmentId = sub.assignmentId AND r.studentId = sub.studentId
        WHERE sub.assignmentId = ?
        ORDER BY s.fullName`,
      [assignmentId]
    );
  }
  /** Replace the file of an existing submission. */
  static replaceLink(id, submitLink, conn = db) {
    return conn.execute("UPDATE submission SET submitLink = ?, taken = 1 WHERE id = ?", [
      submitLink,
      id,
    ]);
  }
  /** The assignment's deadline state and whether this student was evaluated. */
  static submissionWindow(assignmentId, studentId) {
    return db.execute(
      `SELECT a.id, a.timeEnd,
              (a.timeEnd IS NOT NULL AND NOW() > a.timeEnd) AS closed,
              EXISTS (SELECT 1 FROM assignmentResult r
                       WHERE r.assignmentId = a.id AND r.studentId = ?) AS evaluated
         FROM assignments a
        WHERE a.id = ?`,
      [studentId, assignmentId]
    );
  }
  static findByStudentIdAndAssignmentId(id1, id2) {
    return db.execute(
      "SELECT * FROM submission AS s WHERE s.studentId = ? And s.assignmentId = ?",
      [id2, id1]
    );
  }
}

module.exports = Submission;
