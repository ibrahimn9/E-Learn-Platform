const db = require("../config/database");
class Cohort {
  // constructor
  constructor(groupeNumber, idClass, adminCreator) {
    this.groupeNumber = groupeNumber;
    this.idClass = idClass;
    this.adminCreator = adminCreator;
  }
  save(conn = db) {
    return conn.execute(
      `INSERT INTO cohorts (groupeNumber, idClass, adminCreator) VALUES (?,?,?) `,
      [this.groupeNumber, this.idClass, this.adminCreator]
    );
  }
  static findWithId(id) {
    return db.execute("SELECT * FROM cohorts WHERE id = ?", [id]);
  }
  static findById(id, idAdmin) {
    return db.execute(
      "SELECT cohorts.id , cohorts.groupeNumber ,cohorts.adminCreator ,classes.name , classes.specialty FROM cohorts LEFT JOIN classes ON cohorts.idClass = classes.id WHERE cohorts.id = ? AND cohorts.adminCreator = ? ",
      [id, idAdmin]
    );
  }
  static fetchAll(idClass, groupeNumber, adminCreator) {
    // Check if idClass is null or undefined, and set it to NULL if it is
    idClass = idClass || null;

    // Check if groupeNumber is null or undefined, and set it to NULL if it is
    groupeNumber = groupeNumber || null;
    return db.execute(
      "SELECT cohorts.id , cohorts.groupeNumber ,cohorts.adminCreator ,classes.name , classes.specialty FROM cohorts LEFT JOIN classes ON cohorts.idClass = classes.id WHERE (cohorts.idClass = ? OR ? IS NULL) AND (cohorts.groupeNumber = ? OR ? IS NULL ) AND (cohorts.adminCreator = ? )",
      [idClass, idClass, groupeNumber, groupeNumber, adminCreator]
    );
  }
  static getTeachersFromCohortId(idCohort) {
    return db.execute(
      "SELECT idTeacher FROM  cohorte_teacher_association WHERE (cohorte_teacher_association.idCohorte = ?)",
      [idCohort]
    );
  }
  /** Teacher links of several cohorts in one query. */
  static getTeachersFromCohortIds(cohortIds) {
    if (!cohortIds.length) return Promise.resolve([[]]);
    return db.query(
      "SELECT idCohorte, idTeacher FROM cohorte_teacher_association WHERE idCohorte IN (?)",
      [cohortIds]
    );
  }
  /** Ids of the modules taught to a class (a new cohort inherits them). */
  static fetchModulesWithinClass(idClass, conn = db) {
    return conn.execute(
      "SELECT idModule FROM class_module_association WHERE idClass = ?",
      [idClass]
    );
  }
  static deleteById(id) {
    return db.execute("DELETE FROM cohorts WHERE id = ?", [id]);
  }
  static findByClassId(id) {
    return db.execute("SELECT id FROM cohorts WHERE idClass = ? ", [id]);
  }
  static async getCohortIdByClassAndGroupNumber(idClass, groupeNumber) {
    return await db.execute(
      "SELECT id FROM cohorts WHERE idClass = ? AND groupeNumber = ?",
      [idClass, groupeNumber]
    );
  }
  static updateGroupNumber(cohortId, newGroupNumber, conn = db) {
    return conn.execute(
      "UPDATE cohorts SET groupeNumber = ? WHERE id = ?",
      [newGroupNumber, cohortId]
    );
  }
}

module.exports = Cohort;
