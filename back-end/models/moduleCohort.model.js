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
	static fetchAll() {
		return db.execute("SELECT * FROM module_cohorts");
	}
	static deleteByIdModule(id) {
		return db.execute(
			"DELETE FROM module_cohorts WHERE module_id = ?",
			[id]
		);
	}
	static getStudentIds(moduleId) {
		return db.execute(
			"SELECT st.id FROM module_cohorts AS moCohort LEFT JOIN students AS st ON st.cohort_id=moCohort.cohort_id WHERE moCohort.module_id = ? ",
			[moduleId]
		);
	}
}

module.exports = ModuleCohorteAssociation;
