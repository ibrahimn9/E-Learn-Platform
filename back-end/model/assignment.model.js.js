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
      `INSERT INTO assignments (name,description,teacherId,moduleId,timeEnd,uploadedLink) VALUES (?, ?, ?, ?, ?, ?)`,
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
      "SELECT ass.id, ass.name ,ass.description ,ass.timeEnd,ass.timeBegin,ass.uploadedLink, modules.name AS ModuleName ,modules.semester,teachers.fullName AS TeacherName FROM assignments AS ass LEFT JOIN modules ON ass.moduleId =modules.id  LEFT JOIN teachers ON  teachers.id = ass.teacherId  WHERE  (ass.teacherId  LIKE ? OR ? IS NULL) AND (ass.moduleId = ? OR ? IS NULL)",
      [teacherId, teacherId, moduleId, moduleId]
    );
  }

  static getAll(moduleId) {
    moduleId = moduleId || null;
    return db.execute("SELECT * FROM assignments WHERE moduleId = ?", [
      moduleId,
    ]);
  }

  static findById(id) {
    return db.execute(
      `SELECT ass.id, ass.name, ass.description, ass.timeBegin, ass.timeEnd,
              ass.uploadedLink, ass.moduleId, ass.teacherId,
              modules.name AS ModuleName, modules.semester,
              teachers.fullName AS TeacherName,
              (SELECT f.id FROM file f
                WHERE f.assignmentId = ass.id AND f.fileType = 'assignment'
                ORDER BY f.id LIMIT 1) AS fileId
         FROM assignments AS ass
         LEFT JOIN modules ON ass.moduleId = modules.id
         LEFT JOIN teachers ON teachers.id = ass.teacherId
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
      "UPDATE assignments SET name = IFNULL(?, name),  timeEnd = IFNULL(?, timeEnd),description = IFNULL(?, description) ,moduleId = IFNULL(?, moduleId) WHERE id = ?",
      [name, endTime, description, moduleId, id]
    );
  }
  /** Every assignment of the student's modules, with their submission state. */
  static findForStudent(studentId) {
    return db.execute(
      `SELECT a.id, a.name, a.description, a.timeBegin, a.timeEnd, a.moduleId,
              m.name AS moduleName,
              (s.id IS NOT NULL) AS submitted,
              ar.status AS evaluation,
              (a.timeEnd IS NOT NULL AND a.timeEnd < NOW()) AS deadlinePassed
         FROM students st
         JOIN module_cohorte_association mca ON mca.idCohorte = st.idCohorte
         JOIN assignments a ON a.moduleId = mca.idModule
         JOIN modules m ON m.id = a.moduleId
         LEFT JOIN submission s ON s.assignmentId = a.id AND s.studentId = st.id
         LEFT JOIN assignmentResult ar ON ar.assignmentId = a.id AND ar.studentId = st.id
        WHERE st.id = ?
        ORDER BY a.timeEnd IS NULL, a.timeEnd`,
      [studentId]
    );
  }
}

module.exports = Assignment;
