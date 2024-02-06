const db = require("../config/database");


class CohorteTeacherAssociation {
	constructor(idTeacher, idCohorte) {
		this.idTeacher = idTeacher;
		this.idCohorte = idCohorte;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO cohorte_teacher_association (idTeacher,idCohorte) VALUES (?,?) `,
			[this.idTeacher, this.idCohorte]
		);
	}
	static fetchAll() {
		return db.execute("SELECT * FROM cohorte_teacher_association");
	}
	static deleteByIdCohort(id, conn = db) {
		return conn.execute(
			"DELETE FROM cohorte_teacher_association WHERE idCohorte = ?",
			[id]
		);
	}
}

module.exports = CohorteTeacherAssociation;
