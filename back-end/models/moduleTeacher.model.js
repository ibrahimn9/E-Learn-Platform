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
  static fetchAll() {
    return db.execute("SELECT * FROM module_teachers");
  }
  static deleteByIdModule(id) {
    return db.execute(
      "DELETE FROM module_teachers WHERE module_id = ?",
      [id]
    );
  }
  static deleteByIdModuleAndTeacherId(moduleId, teacherId) {
    return db.execute(
      "DELETE FROM module_teachers WHERE module_id = ? AND teacher_id = ?",
      [moduleId, teacherId]
    );
  }
  static deleteTeachers(id, conn = db) {
    return conn.execute(
      "DELETE FROM module_teachers WHERE module_id = ?",
      [id]
    );
  }
}

module.exports = ModuleTeacherAssociation;
