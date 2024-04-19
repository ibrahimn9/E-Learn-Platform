const db = require("../config/database");
class Cohort {
  // constructor
  constructor(groupNumber, classId, createdBy) {
    this.groupNumber = groupNumber;
    this.classId = classId;
    this.createdBy = createdBy;
  }
  save(conn = db) {
    return conn.execute(
      `INSERT INTO cohorts (group_number, class_id, created_by) VALUES (?,?,?) `,
      [this.groupNumber, this.classId, this.createdBy]
    );
  }
  /** One cohort as stored. */
  static findWithId(id) {
    return db.execute("SELECT * FROM cohorts WHERE id = ?", [id]);
  }
  /** One cohort with its class, when the admin `adminId` created it. */
  static findById(id, adminId) {
    return db.execute(
      "SELECT cohorts.id , cohorts.group_number ,cohorts.created_by ,classes.name , classes.specialty FROM cohorts LEFT JOIN classes ON cohorts.class_id = classes.id WHERE cohorts.id = ? AND cohorts.created_by = ? ",
      [id, adminId]
    );
  }
  /**
   * Cohorts with their class, filtered by class, group number and creator (a missing filter matches
   * all).
   */
  static fetchAll(classId, groupNumber, createdBy) {
    // Check if classId is null or undefined, and set it to NULL if it is
    classId = classId || null;

    // Check if groupNumber is null or undefined, and set it to NULL if it is
    groupNumber = groupNumber || null;
    return db.execute(
      "SELECT cohorts.id , cohorts.group_number ,cohorts.created_by ,classes.name , classes.specialty FROM cohorts LEFT JOIN classes ON cohorts.class_id = classes.id WHERE (cohorts.class_id = ? OR ? IS NULL) AND (cohorts.group_number = ? OR ? IS NULL ) AND (cohorts.created_by = ? )",
      [classId, classId, groupNumber, groupNumber, createdBy]
    );
  }
  /** The ids of the teachers of a cohort. */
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
  /** Deletes a cohort; its students stay, without a cohort. */
  static deleteById(id) {
    return db.execute("DELETE FROM cohorts WHERE id = ?", [id]);
  }
  /** The cohort numbered `groupNumber` in a class: one row, or none. */
  static async getCohortIdByClassAndGroupNumber(classId, groupNumber) {
    return await db.execute(
      "SELECT id FROM cohorts WHERE class_id = ? AND group_number = ?",
      [classId, groupNumber]
    );
  }
  /** Renumbers a cohort. */
  static updateGroupNumber(cohortId, newGroupNumber, conn = db) {
    return conn.execute(
      "UPDATE cohorts SET group_number = ? WHERE id = ?",
      [newGroupNumber, cohortId]
    );
  }
}

module.exports = Cohort;
