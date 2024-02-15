const db = require("../config/database");
class AssignmentResult {
  // constructor
  constructor(assignmentId, studentId, status) {
    this.assignmentId = assignmentId;
    this.studentId = studentId;
    this.status = status;
  }
  // Insert the evaluation, or replace the status of an existing one
  upsert() {
    return db.execute(
      `INSERT INTO assignment_results (assignment_id, student_id, status) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status)`,
      [this.assignmentId, this.studentId, this.status]
    );
  }

  save() {
    return db.execute(
      `INSERT INTO assignment_results (assignment_id,student_id,status) VALUES (?,?,?) `,
      [this.assignmentId, this.studentId, this.status]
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
      "SELECT ar.status,ass.name,ass.description,ass.time_begin,ass.time_end,s.full_name FROM assignment_results AS ar LEFT JOIN students AS s ON s.id = ar.student_id LEFT JOIN assignments AS ass ON ar.assignment_id = ass.id  WHERE ar.assignment_id = ? ",
      [id]
    );
  }
  static findByAssignmentAndStudent(assignmentId, studentId) {
    return db.execute(
      "SELECT * FROM assignment_results WHERE assignment_id = ? AND student_id = ?",
      [assignmentId, studentId]
    );
  }

  static updateStatus(assignmentId, studentId, status) {
    return db.execute(
      "UPDATE assignment_results SET status = ? WHERE assignment_id = ? AND student_id = ?",
      [status, assignmentId, studentId]
    );
  }
}

module.exports = AssignmentResult;
