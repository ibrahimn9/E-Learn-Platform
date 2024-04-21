const db = require("../config/database");
const User = require("./user.model");

/** Student accounts: users with the "student" role and a profile row. */
class Student {
  /**
   * @param {import("./user.model").NewAccount} account
   * @param {object} [conn]
   * @returns {Promise<number>} the new user id
   */
  static create({ fullName, email, password, passwordHash, createdBy, cohortId }, conn) {
    return User.create(
      { fullName, email, password, passwordHash, createdBy, cohortId, role: "student" },
      conn
    );
  }

  /** Student with the class and group of their current cohort (for updates). */
  static findWithClass(id) {
    return db.execute(
      `SELECT u.id, u.full_name, u.email, sp.cohort_id, c.class_id, c.group_number
         FROM users u
         JOIN student_profiles sp ON sp.user_id = u.id
         LEFT JOIN cohorts c ON c.id = sp.cohort_id
        WHERE u.id = ?`,
      [id]
    );
  }

  /** Deletes a student account; their answers, results and work go with it. */
  static removeById(id) {
    return User.removeById(id, "student");
  }

  /** Deletes every student of the class (all its cohorts). */
  static removeByClassId(classId) {
    return db.execute(
      `DELETE u FROM users u
         JOIN student_profiles sp ON sp.user_id = u.id
         JOIN cohorts c ON c.id = sp.cohort_id
        WHERE c.class_id = ?`,
      [classId]
    );
  }

  /** Updates the account and the cohort together. */
  static updateDetails(id, { fullName, email, cohortId }) {
    return db.execute(
      `UPDATE users u
         JOIN student_profiles sp ON sp.user_id = u.id
          SET u.full_name = ?, u.email = ?, sp.cohort_id = ?
        WHERE u.id = ?`,
      [fullName, email, cohortId, id]
    );
  }
}

module.exports = Student;
