const db = require("../config/database");

class ModuleCohorteAssociation {
	constructor(cohortId, moduleId) {
		this.cohortId = cohortId;
		this.moduleId = moduleId;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO module_cohorts (module_id,cohort_id) VALUES (?,?) `,
			[this.moduleId, this.cohortId]
		);
	}
	/** The ids of every student of a module: those of the cohorts that follow it. */
	static getStudentIds(moduleId) {
		return db.execute(
			"SELECT sp.user_id AS id FROM module_cohorts AS mc JOIN student_profiles AS sp ON sp.cohort_id = mc.cohort_id WHERE mc.module_id = ?",
			[moduleId]
		);
	}
}

module.exports = ModuleCohorteAssociation;
