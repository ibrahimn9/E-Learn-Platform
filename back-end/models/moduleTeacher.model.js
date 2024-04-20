const db = require("../config/database");
class ModuleTeacherAssociation {
  constructor(moduleId, teacherId) {
    this.moduleId = moduleId;
    this.teacherId = teacherId;
  }
  save(conn = db) {
    return conn.execute(
      `INSERT INTO module_teachers (teacher_id,module_id) VALUES (?,?) `,
      [this.teacherId, this.moduleId]
    );
  }
  /** Removes every teacher from a module (before its new list is saved). */
  static deleteTeachers(id, conn = db) {
    return conn.execute(
      "DELETE FROM module_teachers WHERE module_id = ?",
      [id]
    );
  }
}

module.exports = ModuleTeacherAssociation;
