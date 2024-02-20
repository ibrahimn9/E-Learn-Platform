const db = require("../config/database");
/** The evaluation of a student's work: a grade, feedback, or an older free-text status. */
class AssignmentResult {
  constructor(assignmentId, studentId, { status = null, grade = null, feedback = null, gradedBy = null } = {}) {
    this.assignmentId = assignmentId;
    this.studentId = studentId;
    this.status = status;
    this.grade = grade;
    this.feedback = feedback;
    this.gradedBy = gradedBy;
  }
  /** Insert the evaluation, or replace an existing one. */
  upsert() {
    return db.execute(
      `INSERT INTO assignment_results (assignment_id, student_id, status, grade, feedback, graded_by)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), grade = VALUES(grade),
         feedback = VALUES(feedback), graded_by = VALUES(graded_by)`,
      [this.assignmentId, this.studentId, this.status, this.grade, this.feedback, this.gradedBy]
    );
  }

  static findById(id) {
    return db.execute("SELECT * FROM assignment_results  WHERE id = ?", [id]);
  }

  static deleteById(id) {
    return db.execute("DELETE FROM  assignment_results WHERE id = ?", [id]);
  }
  static findByAssignmentId(id) {
    return db.execute(
      "SELECT ar.status, ar.grade, ar.feedback, ass.max_grade, ass.name,ass.description,ass.time_begin,ass.time_end,s.full_name FROM assignment_results AS ar LEFT JOIN users AS s ON s.id = ar.student_id LEFT JOIN assignments AS ass ON ar.assignment_id = ass.id  WHERE ar.assignment_id = ? ",
      [id]
    );
  }
  /** The best grade given for an assignment, so its maximum cannot go below it. */
  static highestGrade(assignmentId) {
    return db.execute("SELECT MAX(grade) AS grade FROM assignment_results WHERE assignment_id = ?", [
      assignmentId,
    ]);
  }
  static findByAssignmentAndStudent(assignmentId, studentId) {
    return db.execute(
      "SELECT * FROM assignment_results WHERE assignment_id = ? AND student_id = ?",
      [assignmentId, studentId]
    );
  }
}

module.exports = AssignmentResult;
