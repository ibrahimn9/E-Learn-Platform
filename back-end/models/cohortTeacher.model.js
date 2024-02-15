const db = require("../config/database");


class CohorteTeacherAssociation {
	constructor(teacherId, cohortId) {
		this.teacherId = teacherId;
		this.cohortId = cohortId;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO cohort_teachers (teacher_id,cohort_id) VALUES (?,?) `,
			[this.teacherId, this.cohortId]
		);
	}
	static fetchAll() {
		return db.execute("SELECT * FROM cohort_teachers");
	}
	static deleteByIdCohort(id, conn = db) {
		return conn.execute(
			"DELETE FROM cohort_teachers WHERE cohort_id = ?",
			[id]
		);
	}
}

module.exports = CohorteTeacherAssociation;
