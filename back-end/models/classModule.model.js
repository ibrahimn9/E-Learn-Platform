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
}

module.exports = ClassModuleAssociation;
