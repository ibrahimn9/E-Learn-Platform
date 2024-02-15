const db = require("../config/database");
class ClassModuleAssociation {
	constructor(moduleId, classId) {
		this.moduleId = moduleId;
		this.classId = classId;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO class_modules (module_id,class_id) VALUES (?,?) `,
			[this.moduleId, this.classId]
		);
	}
	static fetchAll() {
		return db.execute("SELECT * FROM class_modules");
	}
	static deleteByIdModule(id) {
		return db.execute(
			"DELETE FROM class_modules WHERE module_id = ?",
			[id]
		);
	}
}

module.exports = ClassModuleAssociation;
