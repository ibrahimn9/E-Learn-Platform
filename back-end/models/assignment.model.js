const db = require("../config/database");
class Assignment {
  // constructor
  constructor(name, description, teacherId, moduleId, timeEnd, uploadedLink) {
    this.name = name;
    this.description = description;
    this.teacherId = teacherId;
    this.moduleId = moduleId;
    this.timeEnd = timeEnd || null;
    this.uploadedLink = uploadedLink;
  }
  save(conn = db) {
    return conn.execute(
      `INSERT INTO assignments (name,description,teacher_id,module_id,time_end,uploaded_link) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        this.name,
        this.description,
        this.teacherId,
        this.moduleId,
        this.timeEnd,
        this.uploadedLink,
      ]
    );
  }
  static fetchAll(teacherId, moduleId) {
    teacherId = teacherId || null;
    moduleId = moduleId || null;
    return db.execute(
      "SELECT ass.id, ass.name ,ass.description ,ass.time_end,ass.time_begin,ass.uploaded_link, modules.name AS ModuleName ,modules.semester,teachers.full_name AS TeacherName FROM assignments AS ass LEFT JOIN modules ON ass.module_id =modules.id  LEFT JOIN teachers ON  teachers.id = ass.teacher_id  WHERE  (ass.teacher_id  LIKE ? OR ? IS NULL) AND (ass.module_id = ? OR ? IS NULL)",
      [teacherId, teacherId, moduleId, moduleId]
    );
  }

  static getAll(moduleId) {
    moduleId = moduleId || null;
    return db.execute("SELECT * FROM assignments WHERE module_id = ?", [
      moduleId,
    ]);
  }

  static findById(id) {
    return db.execute(
      `SELECT ass.id, ass.name, ass.description, ass.time_begin, ass.time_end,
              ass.uploaded_link, ass.module_id, ass.teacher_id,
              modules.name AS ModuleName, modules.semester,
              teachers.full_name AS TeacherName,
              (SELECT f.id FROM files f
                WHERE f.assignment_id = ass.id AND f.file_type = 'assignment'
                ORDER BY f.id LIMIT 1) AS fileId
         FROM assignments AS ass
         LEFT JOIN modules ON ass.module_id = modules.id
         LEFT JOIN teachers ON teachers.id = ass.teacher_id
        WHERE ass.id = ?`,
      [id]
    );
  }

  static deleteById(id) {
    return db.execute("DELETE FROM  assignments WHERE id = ?", [id]);
  }
  static updateAssignment(id, name, description, moduleId, endTime) {
    name = name || null;
    endTime = endTime || null;
    description = description || null;
    moduleId = moduleId || null;
    return db.execute(
      "UPDATE assignments SET name = IFNULL(?, name),  time_end = IFNULL(?, time_end),description = IFNULL(?, description) ,module_id = IFNULL(?, module_id) WHERE id = ?",
      [name, endTime, description, moduleId, id]
    );
  }
  /** Every assignment of the student's modules, with their submission state. */
  static findForStudent(studentId) {
    return db.execute(
      `SELECT a.id, a.name, a.description, a.time_begin, a.time_end, a.module_id,
              m.name AS moduleName,
              (s.id IS NOT NULL) AS submitted,
              ar.status AS evaluation,
              (a.time_end IS NOT NULL AND a.time_end < NOW()) AS deadlinePassed
         FROM students st
         JOIN module_cohorts mca ON mca.cohort_id = st.cohort_id
         JOIN assignments a ON a.module_id = mca.module_id
         JOIN modules m ON m.id = a.module_id
         LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = st.id
         LEFT JOIN assignment_results ar ON ar.assignment_id = a.id AND ar.student_id = st.id
        WHERE st.id = ?
        ORDER BY a.time_end IS NULL, a.time_end`,
      [studentId]
    );
  }
}

module.exports = Assignment;
