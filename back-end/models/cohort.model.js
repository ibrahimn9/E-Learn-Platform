const db = require("../config/database");
class Cohort {
  // constructor
  constructor(groupNumber, classId, adminCreator) {
    this.groupNumber = groupNumber;
    this.classId = classId;
    this.adminCreator = adminCreator;
  }
  save(conn = db) {
    return conn.execute(
      `INSERT INTO cohorts (group_number, class_id, admin_creator) VALUES (?,?,?) `,
      [this.groupNumber, this.classId, this.adminCreator]
    );
  }
  static findWithId(id) {
    return db.execute("SELECT * FROM cohorts WHERE id = ?", [id]);
  }
  static findById(id, idAdmin) {
    return db.execute(
      "SELECT cohorts.id , cohorts.group_number ,cohorts.admin_creator ,classes.name , classes.specialty FROM cohorts LEFT JOIN classes ON cohorts.class_id = classes.id WHERE cohorts.id = ? AND cohorts.admin_creator = ? ",
      [id, idAdmin]
    );
  }
  static fetchAll(classId, groupNumber, adminCreator) {
    // Check if classId is null or undefined, and set it to NULL if it is
    classId = classId || null;

    // Check if groupNumber is null or undefined, and set it to NULL if it is
    groupNumber = groupNumber || null;
    return db.execute(
      "SELECT cohorts.id , cohorts.group_number ,cohorts.admin_creator ,classes.name , classes.specialty FROM cohorts LEFT JOIN classes ON cohorts.class_id = classes.id WHERE (cohorts.class_id = ? OR ? IS NULL) AND (cohorts.group_number = ? OR ? IS NULL ) AND (cohorts.admin_creator = ? )",
      [classId, classId, groupNumber, groupNumber, adminCreator]
    );
  }
  static getTeachersFromCohortId(idCohort) {
    return db.execute(
      "SELECT teacher_id FROM  cohort_teachers WHERE (cohort_teachers.cohort_id = ?)",
      [idCohort]
    );
  }
  /** Teacher links of several cohorts in one query. */
  static getTeachersFromCohortIds(cohortIds) {
    if (!cohortIds.length) return Promise.resolve([[]]);
    return db.query(
      "SELECT cohort_id, teacher_id FROM cohort_teachers WHERE cohort_id IN (?)",
      [cohortIds]
    );
  }
  /** Ids of the modules taught to a class (a new cohort inherits them). */
  static fetchModulesWithinClass(classId, conn = db) {
    return conn.execute(
      "SELECT module_id FROM class_modules WHERE class_id = ?",
      [classId]
    );
  }
  static deleteById(id) {
    return db.execute("DELETE FROM cohorts WHERE id = ?", [id]);
  }
  static findByClassId(id) {
    return db.execute("SELECT id FROM cohorts WHERE class_id = ? ", [id]);
  }
  static async getCohortIdByClassAndGroupNumber(classId, groupNumber) {
    return await db.execute(
      "SELECT id FROM cohorts WHERE class_id = ? AND group_number = ?",
      [classId, groupNumber]
    );
  }
  static updateGroupNumber(cohortId, newGroupNumber, conn = db) {
    return conn.execute(
      "UPDATE cohorts SET group_number = ? WHERE id = ?",
      [newGroupNumber, cohortId]
    );
  }
}

module.exports = Cohort;
