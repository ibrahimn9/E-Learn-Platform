const db = require("../config/database");
class Assignment {
  // constructor
  constructor(name, description, teacherId, moduleId, timeEnd, uploadedLink, maxGrade = 20) {
    this.name = name;
    this.description = description;
    this.teacherId = teacherId;
    this.moduleId = moduleId;
    this.timeEnd = timeEnd || null;
    this.uploadedLink = uploadedLink;
    this.maxGrade = maxGrade;
  }
  save(conn = db) {
    return conn.execute(
      `INSERT INTO assignments (name, description, teacher_id, module_id, time_end, uploaded_link, max_grade)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        this.name,
        this.description,
        this.teacherId,
        this.moduleId,
        this.timeEnd,
        this.uploadedLink,
        this.maxGrade,
      ]
    );
  }
  /**
   * Assignments with their module and teacher, filtered by teacher and module (a missing filter
   * matches all).
   */
  static fetchAll(teacherId, moduleId) {
    teacherId = teacherId || null;
    moduleId = moduleId || null;
    return db.execute(
      "SELECT ass.id, ass.name ,ass.description ,ass.time_end,ass.time_begin,ass.uploaded_link, ass.max_grade, modules.name AS ModuleName ,modules.semester,t.full_name AS TeacherName FROM assignments AS ass LEFT JOIN modules ON ass.module_id =modules.id  LEFT JOIN users t ON t.id = ass.teacher_id  WHERE  (ass.teacher_id  LIKE ? OR ? IS NULL) AND (ass.module_id = ? OR ? IS NULL)",
      [teacherId, teacherId, moduleId, moduleId]
    );
  }

  /** Every assignment of a module. */
  static getAll(moduleId) {
    moduleId = moduleId || null;
    return db.execute("SELECT * FROM assignments WHERE module_id = ?", [
      moduleId,
    ]);
  }

  /** One assignment with its module, its teacher and the id of its statement file. */
  static findById(id) {
    return db.execute(
      `SELECT ass.id, ass.name, ass.description, ass.time_begin, ass.time_end,
              ass.uploaded_link, ass.module_id, ass.teacher_id, ass.max_grade,
              modules.name AS ModuleName, modules.semester,
              t.full_name AS TeacherName,
              (SELECT f.id FROM files f
                WHERE f.assignment_id = ass.id AND f.file_type = 'assignment'
                ORDER BY f.id LIMIT 1) AS fileId
         FROM assignments AS ass
         LEFT JOIN modules ON ass.module_id = modules.id
         LEFT JOIN users t ON t.id = ass.teacher_id
        WHERE ass.id = ?`,
      [id]
    );
  }

  /** Deletes an assignment; its submissions, files and grades go with it (foreign keys). */
  static deleteById(id) {
    return db.execute("DELETE FROM  assignments WHERE id = ?", [id]);
  }
  /** Changes the fields given; a null or empty value keeps the stored one. */
  static updateAssignment(id, name, description, moduleId, endTime, maxGrade) {
    return db.execute(
      `UPDATE assignments
          SET name = IFNULL(?, name), time_end = IFNULL(?, time_end),
              description = IFNULL(?, description), module_id = IFNULL(?, module_id),
              max_grade = IFNULL(?, max_grade)
        WHERE id = ?`,
      [name || null, endTime || null, description || null, moduleId || null, maxGrade ?? null, id]
    );
  }

  /** Every assignment of the student's modules, with their submission state. */
  static findForStudent(studentId) {
    return db.execute(
      `SELECT a.id, a.name, a.description, a.time_begin, a.time_end, a.module_id,
              m.name AS moduleName,
              (s.id IS NOT NULL) AS submitted,
              ar.status AS evaluation, ar.grade, ar.feedback, a.max_grade,
              (a.time_end IS NOT NULL AND a.time_end < NOW()) AS deadlinePassed
         FROM student_profiles st
         JOIN module_cohorts mca ON mca.cohort_id = st.cohort_id
         JOIN assignments a ON a.module_id = mca.module_id
         JOIN modules m ON m.id = a.module_id
         LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = st.user_id
         LEFT JOIN assignment_results ar ON ar.assignment_id = a.id AND ar.student_id = st.user_id
        WHERE st.user_id = ?
        ORDER BY a.time_end IS NULL, a.time_end`,
      [studentId]
    );
  }
}

module.exports = Assignment;
